export interface TruckIllustrationProps {
  className?: string;
}

export default function TruckIllustration({ className }: TruckIllustrationProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/truck-illustration.webp"
      alt=""
      width={820}
      height={299}
      className={className}
      draggable={false}
      fetchPriority="high"
      decoding="async"
    />
  );
}
