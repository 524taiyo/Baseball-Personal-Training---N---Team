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
      <p className="rounded-lg bg-amber-50 p-3 text-sm">
        この説明文は下書きです（第{version}版）。専門家の確認が済むまで、架空の選手だけに使います。
      </p>
      {sections.map(({ title, body }) => (
        <div key={title}>
          <h3 className="font-bold">{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}
