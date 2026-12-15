const config = {
  guru: {
    label: "Guru",
    cls: "bg-sky-100 text-sky-700 border-sky-200",
  },
  wakasek: {
    label: "Wakasek",
    cls: "bg-amber-100 text-amber-700 border-amber-200",
  },
  kepsek: {
    label: "Kepsek",
    cls: "bg-purple-100 text-purple-700 border-purple-200",
  },
  developer: {
    label: "Developer",
    cls: "bg-green-100 text-green-700 border-green-200",
  },
};

export default function RoleBadge({ role, size = "sm" }) {
  const c = config[role] || config.guru;
  const sizeCls = size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs";

  return (
    <span
      className={`inline-block rounded-full border font-medium ${c.cls} ${sizeCls}`}
    >
      {c.label}
    </span>
  );
}