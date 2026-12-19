import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json, PartnerRoomStatusDb } from '../../types/database.ts';
import {
  formatPartnerPairCodeDisplay,
  generatePartnerPairCode,
  getExpectedSeatForRound,
  isValidPartnerPairCode,
  normalizePartnerPairCode,
  PARTNER_COOP_COMPLETION_XP,
  PARTNER_PAIR_KEY_TTL_MS,
  type PartnerSeat,
} from './partner-evaluator.ts';

export type PartnerRoomInputMode = 'voice' | 'typed_quiet_lab';

export interface PartnerRoomTurnRecord {
  roundNumber: 1 | 2 | 3 | 4;
  speaker: PartnerSeat;
  speakerName: string;
  transcript: string;
  verifiedDurationSec: number;
  inputMode: PartnerRoomInputMode;
  submittedAt: string;
}

export interface PartnerRoomView {
  roomId: string;
  pairCodeDisplay: string;
  status: PartnerRoomStatusDb;
  mySeat: PartnerSeat;
  hostDisplayName: string;
  guestDisplayName: string | null;
  topicId: string;
  topicTitle: string;
  taskPrompt: string;
  activeRoundIdx: number;
  turns: Record<number, PartnerRoomTurnRecord>;
  pairExpiresAt: string;
  xpAwardedToMe: boolean;
  newTotalXp?: number;
}

export interface PartnerRoomActor {
  mode: 'supabase' | 'dev_preview';
  realUserId: string;
  participantId: string;
  displayName: string;
  serviceClient?: SupabaseClient<Database> | null;
  awardXp?: (
    userId: string,
    amount: number,
    reason: string
  ) => Promise<{ awarded: boolean; newTotalXp?: number }>;
}

export class PartnerRoomError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PartnerRoomError';
    this.status = status;
  }
}

interface InternalPartnerRoomRow {
  id: string;
  pair_code: string;
  host_user_id: string;
  host_display_name: string;
  guest_user_id: string | null;
  guest_display_name: string | null;
  topic_id: string;
  topic_title: string;
  task_prompt: string;
  active_round_idx: number;
  turns_json: Record<number, PartnerRoomTurnRecord>;
  status: PartnerRoomStatusDb;
  xp_awarded_host: boolean;
  xp_awarded_guest: boolean;
  pair_expires_at: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

const ROOM_LIFETIME_MS = 2 * 60 * 60 * 1000;
const CLIENT_ID_RE = /^[a-zA-Z0-9_-]{6,48}$/;

let supabasePartnerTableMissing = false;

const globalForPartnerRooms = globalThis as typeof globalThis & {
  __speakupPartnerRoomStore?: Map<string, InternalPartnerRoomRow>;
};

export function getInMemoryPartnerRoomStore(): Map<
  string,
  InternalPartnerRoomRow
> {
  if (!globalForPartnerRooms.__speakupPartnerRoomStore) {
    globalForPartnerRooms.__speakupPartnerRoomStore = new Map();
  }
  return globalForPartnerRooms.__speakupPartnerRoomStore;
}

/**
 * Resolves participant identity safely:
 * - In 'supabase' mode: ALWAYS strictly uses the verified Supabase Auth UUID.
 * - In 'dev_preview' mode: appends sanitized x-partner-client-id header so two
 *   local browser windows/contexts act as two distinct student accounts.
 */
export function resolvePartnerParticipantId(
  mode: 'supabase' | 'dev_preview',
  realUserId: string,
  rawClientIdHeader: string | null
): string {
  if (mode === 'supabase') {
    return realUserId;
  }
  const trimmed = rawClientIdHeader?.trim() ?? '';
  if (CLIENT_ID_RE.test(trimmed)) {
    return `${realUserId}:${trimmed}`;
  }
  return realUserId;
}

function sanitizeDisplayName(raw: string | undefined, fallback: string): string {
  const cleaned = (raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned || fallback;
}

function sanitizeTopicField(raw: string, maxLen: number, fallback: string): string {
  const cleaned = raw.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function parseTurnsJson(raw: unknown): Record<number, PartnerRoomTurnRecord> {
  const parsed: Record<number, PartnerRoomTurnRecord> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return parsed;
  }
  for (const [k, val] of Object.entries(raw as Record<string, unknown>)) {
    const roundNum = Number(k);
    if (
      (roundNum === 1 || roundNum === 2 || roundNum === 3 || roundNum === 4) &&
      val &&
      typeof val === 'object'
    ) {
      const rec = val as Partial<PartnerRoomTurnRecord>;
      if (typeof rec.transcript === 'string' && rec.transcript.trim()) {
        parsed[roundNum] = {
          roundNumber: roundNum,
          speaker: rec.speaker === 'B' ? 'B' : 'A',
          speakerName:
            typeof rec.speakerName === 'string' && rec.speakerName.trim()
              ? rec.speakerName.trim()
              : rec.speaker === 'B'
                ? 'Partner B'
                : 'Partner A',
          transcript: rec.transcript.trim(),
          verifiedDurationSec:
            typeof rec.verifiedDurationSec === 'number' &&
            Number.isFinite(rec.verifiedDurationSec)
              ? Math.max(1, Math.min(120, Math.round(rec.verifiedDurationSec)))
              : 10,
          inputMode:
            rec.inputMode === 'typed_quiet_lab' ? 'typed_quiet_lab' : 'voice',
          submittedAt:
            typeof rec.submittedAt === 'string'
              ? rec.submittedAt
              : new Date().toISOString(),
        };
      }
    }
  }
  return parsed;
}

function toInternalRow(
  dbRow: Database['public']['Tables']['partner_speaking_rooms']['Row']
): InternalPartnerRoomRow {
  return {
    id: dbRow.id,
    pair_code: dbRow.pair_code,
    host_user_id: dbRow.host_user_id,
    host_display_name: dbRow.host_display_name,
    guest_user_id: dbRow.guest_user_id,
    guest_display_name: dbRow.guest_display_name,
    topic_id: dbRow.topic_id,
    topic_title: dbRow.topic_title,
    task_prompt: dbRow.task_prompt,
    active_round_idx: dbRow.active_round_idx,
    turns_json: parseTurnsJson(dbRow.turns_json),
    status: dbRow.status,
    xp_awarded_host: dbRow.xp_awarded_host,
    xp_awarded_guest: dbRow.xp_awarded_guest,
    pair_expires_at: dbRow.pair_expires_at,
    expires_at: dbRow.expires_at,
    created_at: dbRow.created_at,
    updated_at: dbRow.updated_at,
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    (typeof error.message === 'string' &&
      error.message.includes('partner_speaking_rooms') &&
      error.message.includes('does not exist'))
  );
}

function shouldUseSupabase(actor: PartnerRoomActor): boolean {
  return (
    actor.mode === 'supabase' &&
    Boolean(actor.serviceClient) &&
    !supabasePartnerTableMissing
  );
}

function handleSupabaseTableFallback(): void {
  if (!supabasePartnerTableMissing) {
    supabasePartnerTableMissing = true;
    console.warn(
      '[partner-room] public.partner_speaking_rooms table unavailable (42P01); falling back to in-memory room store.'
    );
  }
}

function pruneExpiredInMemoryRooms(nowMs: number): void {
  const store = getInMemoryPartnerRoomStore();
  for (const [id, room] of store.entries()) {
    const exp = Date.parse(room.expires_at);
    if (Number.isFinite(exp) && exp <= nowMs) {
      store.delete(id);
    }
  }
}

function resolveParticipantSeat(
  row: InternalPartnerRoomRow,
  participantId: string
): PartnerSeat {
  if (row.host_user_id === participantId) return 'A';
  if (row.guest_user_id === participantId) return 'B';
  throw new PartnerRoomError(
    'You do not have access to this Co-Op partner room.',
    403
  );
}

function buildRoomView(
  row: InternalPartnerRoomRow,
  mySeat: PartnerSeat,
  newTotalXp?: number
): PartnerRoomView {
  return {
    roomId: row.id,
    pairCodeDisplay: formatPartnerPairCodeDisplay(row.pair_code),
    status: row.status,
    mySeat,
    hostDisplayName: row.host_display_name,
    guestDisplayName: row.guest_display_name,
    topicId: row.topic_id,
    topicTitle: row.topic_title,
    taskPrompt: row.task_prompt,
    activeRoundIdx: row.active_round_idx,
    turns: row.turns_json,
    pairExpiresAt: row.pair_expires_at,
    xpAwardedToMe:
      mySeat === 'A' ? row.xp_awarded_host : row.xp_awarded_guest,
    ...(typeof newTotalXp === 'number' ? { newTotalXp } : {}),
  };
}

function computeNextActiveRoundIdx(
  turns: Record<number, PartnerRoomTurnRecord>
): number {
  for (let idx = 0; idx < 4; idx += 1) {
    if (!turns[idx + 1]) {
      return idx;
    }
  }
  return 3;
}

function isAllFourRoundsComplete(
  turns: Record<number, PartnerRoomTurnRecord>
): boolean {
  return Boolean(turns[1] && turns[2] && turns[3] && turns[4]);
}

async function claimCompletionXpIfNeeded(
  row: InternalPartnerRoomRow,
  seat: PartnerSeat,
  actor: PartnerRoomActor
): Promise<{ row: InternalPartnerRoomRow; newTotalXp?: number }> {
  if (row.status !== 'completed') {
    return { row };
  }
  const alreadyAwarded =
    seat === 'A' ? row.xp_awarded_host : row.xp_awarded_guest;
  if (alreadyAwarded) {
    return { row };
  }

  let newTotalXp: number | undefined;
  if (actor.awardXp) {
    try {
      const res = await actor.awardXp(
        actor.realUserId,
        PARTNER_COOP_COMPLETION_XP,
        'partner_online_coop_4_rounds'
      );
      if (typeof res.newTotalXp === 'number') {
        newTotalXp = res.newTotalXp;
      }
    } catch {
      // Non-blocking: still mark room XP claim to avoid repeated loops.
    }
  }

  const nowIso = new Date().toISOString();
  const updatedRow: InternalPartnerRoomRow = {
    ...row,
    xp_awarded_host: seat === 'A' ? true : row.xp_awarded_host,
    xp_awarded_guest: seat === 'B' ? true : row.xp_awarded_guest,
    updated_at: nowIso,
  };

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const patch =
      seat === 'A'
        ? { xp_awarded_host: true, updated_at: nowIso }
        : { xp_awarded_guest: true, updated_at: nowIso };
    const { error } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .update(patch)
      .eq('id', row.id);
    if (isMissingTableError(error)) {
      handleSupabaseTableFallback();
    }
  } else {
    getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
  }

  return { row: updatedRow, newTotalXp };
}

export async function createPartnerRoom(
  actor: PartnerRoomActor,
  input: {
    topicId: string;
    topicTitle: string;
    taskPrompt: string;
    displayName?: string;
  }
): Promise<PartnerRoomView> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const pairExpiresIso = new Date(nowMs + PARTNER_PAIR_KEY_TTL_MS).toISOString();
  const expiresIso = new Date(nowMs + ROOM_LIFETIME_MS).toISOString();
  const hostName = sanitizeDisplayName(
    input.displayName ?? actor.displayName,
    'Partner A'
  );
  const topicId = sanitizeTopicField(input.topicId, 80, 'general');
  const topicTitle = sanitizeTopicField(
    input.topicTitle,
    140,
    'Classmate Co-Op Dialogue'
  );
  const taskPrompt = sanitizeTopicField(
    input.taskPrompt,
    400,
    'Take turns sharing clear ideas, asking follow-up questions, and summarizing together.'
  );

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const pairCode = generatePartnerPairCode();
      const { data, error } = await actor.serviceClient
        .from('partner_speaking_rooms')
        .insert({
          pair_code: pairCode,
          host_user_id: actor.participantId,
          host_display_name: hostName,
          topic_id: topicId,
          topic_title: topicTitle,
          task_prompt: taskPrompt,
          active_round_idx: 0,
          turns_json: {} as Json,
          status: 'waiting',
          xp_awarded_host: false,
          xp_awarded_guest: false,
          pair_expires_at: pairExpiresIso,
          expires_at: expiresIso,
          updated_at: nowIso,
        })
        .select('*')
        .single();

      if (!error && data) {
        return buildRoomView(toInternalRow(data), 'A');
      }
      if (isMissingTableError(error)) {
        handleSupabaseTableFallback();
        break;
      }
      if (error?.code === '23505') {
        continue; // Unique waiting pair_code collision — regenerate
      }
      throw new PartnerRoomError(
        'Could not create online partner room right now. Please try again.',
        500
      );
    }
  }

  // In-memory store (dev_preview or graceful 42P01 fallback)
  pruneExpiredInMemoryRooms(nowMs);
  const store = getInMemoryPartnerRoomStore();
  let pairCode = generatePartnerPairCode();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const exists = Array.from(store.values()).some(
      (r) => r.status === 'waiting' && r.pair_code === pairCode
    );
    if (!exists) break;
    pairCode = generatePartnerPairCode();
  }

  const row: InternalPartnerRoomRow = {
    id: globalThis.crypto.randomUUID(),
    pair_code: pairCode,
    host_user_id: actor.participantId,
    host_display_name: hostName,
    guest_user_id: null,
    guest_display_name: null,
    topic_id: topicId,
    topic_title: topicTitle,
    task_prompt: taskPrompt,
    active_round_idx: 0,
    turns_json: {},
    status: 'waiting',
    xp_awarded_host: false,
    xp_awarded_guest: false,
    pair_expires_at: pairExpiresIso,
    expires_at: expiresIso,
    created_at: nowIso,
    updated_at: nowIso,
  };
  store.set(row.id, row);
  return buildRoomView(row, 'A');
}

export async function joinPartnerRoomByCode(
  actor: PartnerRoomActor,
  input: {
    pairCode: string;
    displayName?: string;
  }
): Promise<PartnerRoomView> {
  if (!isValidPartnerPairCode(input.pairCode)) {
    throw new PartnerRoomError(
      'Enter a valid 6-character Pair Key (for example, 7K4-9M2).',
      400
    );
  }
  const normalizedCode = normalizePartnerPairCode(input.pairCode);
  const guestName = sanitizeDisplayName(
    input.displayName ?? actor.displayName,
    'Partner B'
  );
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const { data: candidates, error: lookupError } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .select('*')
      .eq('pair_code', normalizedCode)
      .order('created_at', { ascending: false })
      .limit(5);

    if (isMissingTableError(lookupError)) {
      handleSupabaseTableFallback();
    } else if (lookupError) {
      throw new PartnerRoomError(
        'Could not look up that Pair Key right now. Please try again.',
        500
      );
    } else {
      const waitingRow = (candidates ?? []).find(
        (r) => r.status === 'waiting' && r.guest_user_id === null
      );
      if (!waitingRow) {
        const claimed = (candidates ?? []).find(
          (r) => r.status === 'active' || r.status === 'completed'
        );
        if (claimed) {
          throw new PartnerRoomError(
            'That Pair Key has already been claimed by another classmate.',
            409
          );
        }
        throw new PartnerRoomError(
          'No waiting room found for that Pair Key. Check the 6 characters with your classmate.',
          404
        );
      }

      if (Date.parse(waitingRow.pair_expires_at) <= nowMs) {
        await actor.serviceClient
          .from('partner_speaking_rooms')
          .update({ status: 'closed', updated_at: nowIso })
          .eq('id', waitingRow.id);
        throw new PartnerRoomError(
          'This temporary Pair Key expired. Ask your classmate to generate a fresh key.',
          410
        );
      }

      if (waitingRow.host_user_id === actor.participantId) {
        throw new PartnerRoomError(
          'This Pair Key belongs to your own account. Ask your classmate to sign into their own account and enter the key, or use Shared PC mode.',
          409
        );
      }

      const { data: joined, error: updateError } = await actor.serviceClient
        .from('partner_speaking_rooms')
        .update({
          guest_user_id: actor.participantId,
          guest_display_name: guestName,
          status: 'active',
          updated_at: nowIso,
        })
        .eq('id', waitingRow.id)
        .eq('status', 'waiting')
        .is('guest_user_id', null)
        .select('*')
        .maybeSingle();

      if (updateError) {
        throw new PartnerRoomError(
          'Could not join the partner room right now. Please try again.',
          500
        );
      }
      if (!joined) {
        throw new PartnerRoomError(
          'That Pair Key was just claimed by another classmate.',
          409
        );
      }
      return buildRoomView(toInternalRow(joined), 'B');
    }
  }

  // In-memory store
  pruneExpiredInMemoryRooms(nowMs);
  const store = getInMemoryPartnerRoomStore();
  const matchingRooms = Array.from(store.values())
    .filter((r) => r.pair_code === normalizedCode)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const waitingRow = matchingRooms.find(
    (r) => r.status === 'waiting' && r.guest_user_id === null
  );
  if (!waitingRow) {
    const claimed = matchingRooms.find(
      (r) => r.status === 'active' || r.status === 'completed'
    );
    if (claimed) {
      throw new PartnerRoomError(
        'That Pair Key has already been claimed by another classmate.',
        409
      );
    }
    throw new PartnerRoomError(
      'No waiting room found for that Pair Key. Check the 6 characters with your classmate.',
      404
    );
  }

  if (Date.parse(waitingRow.pair_expires_at) <= nowMs) {
    waitingRow.status = 'closed';
    waitingRow.updated_at = nowIso;
    store.set(waitingRow.id, waitingRow);
    throw new PartnerRoomError(
      'This temporary Pair Key expired. Ask your classmate to generate a fresh key.',
      410
    );
  }

  if (waitingRow.host_user_id === actor.participantId) {
    throw new PartnerRoomError(
      'This Pair Key belongs to your own account. Ask your classmate to sign into their own account and enter the key, or use Shared PC mode.',
      409
    );
  }

  const updated: InternalPartnerRoomRow = {
    ...waitingRow,
    guest_user_id: actor.participantId,
    guest_display_name: guestName,
    status: 'active',
    updated_at: nowIso,
  };
  store.set(updated.id, updated);
  return buildRoomView(updated, 'B');
}

async function fetchRoomRow(
  actor: PartnerRoomActor,
  roomId: string
): Promise<InternalPartnerRoomRow> {
  if (!roomId || roomId.length > 80) {
    throw new PartnerRoomError('Invalid partner room ID.', 400);
  }

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const { data, error } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .select('*')
      .eq('id', roomId)
      .maybeSingle();

    if (isMissingTableError(error)) {
      handleSupabaseTableFallback();
    } else if (error) {
      throw new PartnerRoomError(
        'Could not load partner room status right now.',
        500
      );
    } else {
      if (!data) {
        throw new PartnerRoomError('Partner room not found or expired.', 404);
      }
      return toInternalRow(data);
    }
  }

  pruneExpiredInMemoryRooms(Date.now());
  const row = getInMemoryPartnerRoomStore().get(roomId);
  if (!row) {
    throw new PartnerRoomError('Partner room not found or expired.', 404);
  }
  return row;
}

export async function getPartnerRoomForParticipant(
  actor: PartnerRoomActor,
  roomId: string
): Promise<PartnerRoomView> {
  let row = await fetchRoomRow(actor, roomId);
  const mySeat = resolveParticipantSeat(row, actor.participantId);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Auto-close expired waiting keys cleanly
  if (row.status === 'waiting' && Date.parse(row.pair_expires_at) <= nowMs) {
    row = { ...row, status: 'closed', updated_at: nowIso };
    if (shouldUseSupabase(actor) && actor.serviceClient) {
      await actor.serviceClient
        .from('partner_speaking_rooms')
        .update({ status: 'closed', updated_at: nowIso })
        .eq('id', row.id);
    } else {
      getInMemoryPartnerRoomStore().set(row.id, row);
    }
  }

  // Claim +25 XP on poll when partner completed Round 4
  const claimed = await claimCompletionXpIfNeeded(row, mySeat, actor);
  return buildRoomView(claimed.row, mySeat, claimed.newTotalXp);
}

export async function submitPartnerRoomTurn(
  actor: PartnerRoomActor,
  input: {
    roomId: string;
    roundNumber: number;
    transcript: string;
    verifiedDurationSec: number;
    inputMode?: PartnerRoomInputMode;
  }
): Promise<PartnerRoomView> {
  const row = await fetchRoomRow(actor, input.roomId);
  const mySeat = resolveParticipantSeat(row, actor.participantId);

  if (row.status === 'closed') {
    throw new PartnerRoomError(
      'This partner room has been closed. Start a fresh Pair Key to connect again.',
      409
    );
  }
  if (row.status === 'waiting') {
    throw new PartnerRoomError(
      'Wait for your classmate to join with the Pair Key before starting Round 1.',
      409
    );
  }
  if (row.status === 'completed') {
    throw new PartnerRoomError(
      'All 4 rounds are already complete! Start a New Topic Rematch to speak another 4 rounds.',
      409
    );
  }

  const roundNumber = Math.floor(input.roundNumber);
  if (
    roundNumber !== 1 &&
    roundNumber !== 2 &&
    roundNumber !== 3 &&
    roundNumber !== 4
  ) {
    throw new PartnerRoomError('Round number must be between 1 and 4.', 400);
  }

  const expectedSeat = getExpectedSeatForRound(roundNumber);
  if (mySeat !== expectedSeat) {
    throw new PartnerRoomError(
      'It is currently your partner’s turn on the microphone.',
      403
    );
  }

  const transcript = input.transcript.replace(/\s+/g, ' ').trim();
  if (transcript.length < 1 || transcript.length > 900) {
    throw new PartnerRoomError(
      'Turn transcript must be between 1 and 900 characters.',
      400
    );
  }

  const verifiedDurationSec = Math.max(
    1,
    Math.min(120, Math.round(input.verifiedDurationSec || 10))
  );
  const nowIso = new Date().toISOString();
  const speakerName =
    mySeat === 'A'
      ? row.host_display_name
      : row.guest_display_name ?? 'Partner B';

  const nextTurns: Record<number, PartnerRoomTurnRecord> = {
    ...row.turns_json,
    [roundNumber]: {
      roundNumber,
      speaker: mySeat,
      speakerName,
      transcript,
      verifiedDurationSec,
      inputMode:
        input.inputMode === 'typed_quiet_lab' ? 'typed_quiet_lab' : 'voice',
      submittedAt: nowIso,
    },
  };

  const allComplete = isAllFourRoundsComplete(nextTurns);
  const nextStatus: PartnerRoomStatusDb = allComplete ? 'completed' : 'active';
  const nextActiveRoundIdx = computeNextActiveRoundIdx(nextTurns);

  let updatedRow: InternalPartnerRoomRow = {
    ...row,
    turns_json: nextTurns,
    active_round_idx: nextActiveRoundIdx,
    status: nextStatus,
    updated_at: nowIso,
  };

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const { data, error } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .update({
        turns_json: nextTurns as unknown as Json,
        active_round_idx: nextActiveRoundIdx,
        status: nextStatus,
        updated_at: nowIso,
      })
      .eq('id', row.id)
      .select('*')
      .single();

    if (isMissingTableError(error)) {
      handleSupabaseTableFallback();
      getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
    } else if (error || !data) {
      throw new PartnerRoomError(
        'Could not save your speaking turn right now. Please try again.',
        500
      );
    } else {
      updatedRow = toInternalRow(data);
    }
  } else {
    getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
  }

  const claimed = await claimCompletionXpIfNeeded(updatedRow, mySeat, actor);
  return buildRoomView(claimed.row, mySeat, claimed.newTotalXp);
}

export async function rematchPartnerRoom(
  actor: PartnerRoomActor,
  input: {
    roomId: string;
    topicId?: string;
    topicTitle?: string;
    taskPrompt?: string;
  }
): Promise<PartnerRoomView> {
  const row = await fetchRoomRow(actor, input.roomId);
  const mySeat = resolveParticipantSeat(row, actor.participantId);
  if (row.status === 'closed') {
    throw new PartnerRoomError('This partner room is already closed.', 409);
  }

  const nowIso = new Date().toISOString();
  const nextTopicId = input.topicId
    ? sanitizeTopicField(input.topicId, 80, row.topic_id)
    : row.topic_id;
  const nextTopicTitle = input.topicTitle
    ? sanitizeTopicField(input.topicTitle, 140, row.topic_title)
    : row.topic_title;
  const nextTaskPrompt = input.taskPrompt
    ? sanitizeTopicField(input.taskPrompt, 400, row.task_prompt)
    : row.task_prompt;
  const nextStatus: PartnerRoomStatusDb = row.guest_user_id
    ? 'active'
    : 'waiting';

  let updatedRow: InternalPartnerRoomRow = {
    ...row,
    topic_id: nextTopicId,
    topic_title: nextTopicTitle,
    task_prompt: nextTaskPrompt,
    turns_json: {},
    active_round_idx: 0,
    status: nextStatus,
    xp_awarded_host: false,
    xp_awarded_guest: false,
    updated_at: nowIso,
  };

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const { data, error } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .update({
        topic_id: nextTopicId,
        topic_title: nextTopicTitle,
        task_prompt: nextTaskPrompt,
        turns_json: {} as Json,
        active_round_idx: 0,
        status: nextStatus,
        xp_awarded_host: false,
        xp_awarded_guest: false,
        updated_at: nowIso,
      })
      .eq('id', row.id)
      .select('*')
      .single();

    if (isMissingTableError(error)) {
      handleSupabaseTableFallback();
      getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
    } else if (error || !data) {
      throw new PartnerRoomError(
        'Could not start rematch right now. Please try again.',
        500
      );
    } else {
      updatedRow = toInternalRow(data);
    }
  } else {
    getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
  }

  return buildRoomView(updatedRow, mySeat);
}

export async function closePartnerRoom(
  actor: PartnerRoomActor,
  roomId: string
): Promise<PartnerRoomView> {
  const row = await fetchRoomRow(actor, roomId);
  const mySeat = resolveParticipantSeat(row, actor.participantId);
  const nowIso = new Date().toISOString();

  let updatedRow: InternalPartnerRoomRow = {
    ...row,
    status: 'closed',
    updated_at: nowIso,
  };

  if (shouldUseSupabase(actor) && actor.serviceClient) {
    const { data, error } = await actor.serviceClient
      .from('partner_speaking_rooms')
      .update({ status: 'closed', updated_at: nowIso })
      .eq('id', row.id)
      .select('*')
      .single();

    if (isMissingTableError(error)) {
      handleSupabaseTableFallback();
      getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
    } else if (!error && data) {
      updatedRow = toInternalRow(data);
    }
  } else {
    getInMemoryPartnerRoomStore().set(updatedRow.id, updatedRow);
  }

  return buildRoomView(updatedRow, mySeat);
}
