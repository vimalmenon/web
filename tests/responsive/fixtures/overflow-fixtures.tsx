// Self-check fixture only; this intentionally trips every responsive lint rule.
export const overflowFixtures = (
  <div>
    <div className="w-[720px]" />
    <div className="grid grid-cols-3" />
    <div className="whitespace-pre-wrap" />
    <div className="w-fit" />
    <div className="min-w-fit" />
    <div className="overflow-x-hidden" />
    <div className="whitespace-nowrap" />
    <div className="flex flex-nowrap" />
    <div className="truncate" />
  </div>
);
