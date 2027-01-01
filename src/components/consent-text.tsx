/** 同意の前に読む説明文 */
export function ConsentText({
  version,
  sections,
}: {
  version: number;
  sections: { title: string; body: string }[];
}) {
  return (
    <div className="space-y-3">
      {sections.map(({ title, body }) => (
        <div key={title}>
          <h3 className="font-bold">{title}</h3>
          <p>{body}</p>
        </div>
      ))}
      <p className="text-sm text-slate-600">説明文 第{version}版</p>
    </div>
  );
}
