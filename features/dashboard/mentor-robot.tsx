export function MentorRobotThumbsUp({
  className = "h-28 w-28 sm:h-32 sm:w-32",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 140"
      className={className}
      role="img"
      aria-label="CampusGrow AI Mentor giving a thumbs up"
    >
      <defs>
        <linearGradient id="cgBotShellA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D7EAE2" />
        </linearGradient>
        <linearGradient id="cgBotNavyA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0C3866" />
          <stop offset="100%" stopColor="#05213F" />
        </linearGradient>
        <linearGradient id="cgBotGreenA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1ED794" />
          <stop offset="100%" stopColor="#0A9363" />
        </linearGradient>
      </defs>

      {/* Graduation Cap */}
      <polygon points="74,10 116,24 74,38 32,24" fill="url(#cgBotNavyA)" />
      <path d="M50 31 V41 C50 45 98 45 98 41 V31" fill="#082D54" />
      <path d="M110 26 V44" stroke="#E5B73B" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="110" cy="46" r="3" fill="#E5B73B" />

      {/* Sparkle lines on left */}
      <path d="M22 44 L14 39 M20 53 L10 53 M24 62 L15 66" stroke="#16865A" strokeWidth="2.5" strokeLinecap="round" />

      {/* Ear pods */}
      <rect x="28" y="54" width="9" height="22" rx="4.5" fill="url(#cgBotNavyA)" />
      <rect x="111" y="54" width="9" height="22" rx="4.5" fill="url(#cgBotNavyA)" />
      <circle cx="32.5" cy="65" r="2.5" fill="#1ED794" />
      <circle cx="115.5" cy="65" r="2.5" fill="#1ED794" />

      {/* Head */}
      <rect x="35" y="38" width="78" height="52" rx="22" fill="url(#cgBotShellA)" stroke="#0A3058" strokeWidth="2.5" />
      {/* Visor */}
      <rect x="44" y="47" width="60" height="33" rx="14" fill="url(#cgBotNavyA)" />
      {/* Eyes */}
      <path d="M54 62 Q60 55 66 62" fill="none" stroke="#39F3B2" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M82 62 Q88 55 94 62" fill="none" stroke="#39F3B2" strokeWidth="3.5" strokeLinecap="round" />
      {/* Smile */}
      <path d="M68 70 Q74 75 80 70" fill="none" stroke="#DDF8EC" strokeWidth="2.5" strokeLinecap="round" />

      {/* Torso */}
      <rect x="48" y="93" width="52" height="38" rx="16" fill="url(#cgBotShellA)" stroke="#0A3058" strokeWidth="2.5" />
      {/* CG Chest Badge */}
      <circle cx="74" cy="112" r="11" fill="url(#cgBotNavyA)" />
      <text x="74" y="116" textAnchor="middle" fill="#39F3B2" fontSize="11" fontWeight="800">
        G
      </text>

      {/* Thumbs-up Left Arm */}
      <path d="M48 104 Q30 100 28 84" fill="none" stroke="url(#cgBotNavyA)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="28" cy="80" r="7" fill="url(#cgBotShellA)" stroke="#0A3058" strokeWidth="2" />
      <path d="M28 73 V64" stroke="url(#cgBotGreenA)" strokeWidth="4.5" strokeLinecap="round" />

      {/* Right Arm */}
      <path d="M100 104 Q114 110 116 122" fill="none" stroke="url(#cgBotNavyA)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="116" cy="124" r="6" fill="url(#cgBotShellA)" stroke="#0A3058" strokeWidth="2" />
    </svg>
  );
}

export function MentorRobotWave({
  className = "h-28 w-36 sm:h-32 sm:w-40",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 170 140"
      className={className}
      role="img"
      aria-label="CampusGrow AI Mentor waving with a chat bubble and lightbulb"
    >
      <defs>
        <linearGradient id="cgBotShellB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D7EAE2" />
        </linearGradient>
        <linearGradient id="cgBotNavyB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0C3866" />
          <stop offset="100%" stopColor="#05213F" />
        </linearGradient>
      </defs>

      {/* Speech Bubble on left */}
      <rect x="6" y="16" width="46" height="32" rx="14" fill="#FFFFFF" opacity="0.92" />
      <polygon points="38,45 48,45 50,54" fill="#FFFFFF" opacity="0.92" />
      <circle cx="20" cy="28" r="2.5" fill="#16865A" />
      <rect x="27" y="26" width="16" height="4" rx="2" fill="#16865A" />
      <rect x="17" y="34" width="22" height="4" rx="2" fill="#75C99A" />

      {/* Lightbulb on top right */}
      <circle cx="152" cy="44" r="9" fill="#FFE066" />
      <rect x="148" y="52" width="8" height="4" rx="1.5" fill="#526781" />
      <path d="M152 29 V25 M164 40 H168 M137 40 H141" stroke="#E5B73B" strokeWidth="2" strokeLinecap="round" />

      {/* Graduation Cap */}
      <polygon points="100,12 140,26 100,40 60,26" fill="url(#cgBotNavyB)" />
      <path d="M77 33 V43 C77 47 123 47 123 43 V33" fill="#082D54" />
      <path d="M135 28 V45" stroke="#E5B73B" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="135" cy="47" r="3" fill="#E5B73B" />

      {/* Ear pods */}
      <rect x="55" y="56" width="9" height="20" rx="4.5" fill="url(#cgBotNavyB)" />
      <rect x="136" y="56" width="9" height="20" rx="4.5" fill="url(#cgBotNavyB)" />
      <circle cx="59.5" cy="66" r="2.5" fill="#1ED794" />
      <circle cx="140.5" cy="66" r="2.5" fill="#1ED794" />

      {/* Head */}
      <rect x="62" y="40" width="76" height="50" rx="22" fill="url(#cgBotShellB)" stroke="#0A3058" strokeWidth="2.5" />
      <rect x="71" y="49" width="58" height="32" rx="13" fill="url(#cgBotNavyB)" />
      <path d="M81 63 Q87 56 93 63" fill="none" stroke="#39F3B2" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M107 63 Q113 56 119 63" fill="none" stroke="#39F3B2" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M94 71 Q100 76 106 71" fill="none" stroke="#DDF8EC" strokeWidth="2.5" strokeLinecap="round" />

      {/* Torso */}
      <rect x="74" y="93" width="52" height="38" rx="16" fill="url(#cgBotShellB)" stroke="#0A3058" strokeWidth="2.5" />
      <circle cx="100" cy="112" r="11" fill="url(#cgBotNavyB)" />
      <text x="100" y="116" textAnchor="middle" fill="#39F3B2" fontSize="11" fontWeight="800">
        G
      </text>

      {/* Waving Hand */}
      <path d="M74 104 Q54 96 52 78" fill="none" stroke="url(#cgBotNavyB)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="51" cy="75" r="7" fill="url(#cgBotShellB)" stroke="#0A3058" strokeWidth="2" />

      {/* Right Arm */}
      <path d="M126 104 Q140 110 142 122" fill="none" stroke="url(#cgBotNavyB)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="142" cy="124" r="6" fill="url(#cgBotShellB)" stroke="#0A3058" strokeWidth="2" />
    </svg>
  );
}
