interface Props {
  count?: number;
  height?: string;
}

export default function SkeletonCard({ count = 3, height = 'h-16' }: Props) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`${height} skeleton-pulse w-full`} />
      ))}
    </>
  );
}
