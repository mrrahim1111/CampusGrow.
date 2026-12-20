import Image from "next/image";

export function MentorRobotThumbsUp({
  className = "h-36 w-36 sm:h-40 sm:w-40",
}: {
  className?: string;
}) {
  return (
    <div className={`relative select-none ${className}`}>
      <Image
        src="/brand/mentor-robot-thumbsup.png"
        alt="CampusGrow 3D AI Mentor giving a thumbs up"
        fill
        sizes="(max-width: 640px) 160px, 180px"
        className="object-contain object-bottom drop-shadow-[0_6px_14px_rgba(6,43,80,0.14)]"
        priority
      />
    </div>
  );
}

export function MentorRobotWave({
  className = "h-40 w-40 sm:h-44 sm:w-44",
}: {
  className?: string;
}) {
  return (
    <div className={`relative select-none ${className}`}>
      <Image
        src="/brand/mentor-robot-wave.png"
        alt="CampusGrow 3D AI Mentor waving with chat bubble and lightbulb"
        fill
        sizes="(max-width: 640px) 180px, 200px"
        className="object-contain object-bottom drop-shadow-[0_6px_14px_rgba(6,43,80,0.14)]"
      />
    </div>
  );
}
