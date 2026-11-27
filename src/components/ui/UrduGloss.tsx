interface UrduGlossProps {
  text: string;
  className?: string;
}

export function UrduGloss({ text, className = '' }: UrduGlossProps) {
  return (
    <div className={`urdu-gloss ${className}`.trim()} lang="ur" dir="rtl">
      <span>{text}</span>
    </div>
  );
}
