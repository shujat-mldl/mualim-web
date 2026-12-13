interface UrduGlossProps {
  text: string;
  className?: string;
}

export function UrduGloss({ text, className = '' }: UrduGlossProps) {
  return (
    <div className={`urdu-gloss ${className}`.trim()} lang="ur" dir="rtl">
      <bdi className="urdu-gloss-text">{text}</bdi>
      <span className="urdu-gloss-tag" dir="ltr" aria-hidden="true">
        URDU
      </span>
    </div>
  );
}
