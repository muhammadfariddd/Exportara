export default function Brand({ showName = false }: { showName?: boolean }) {
  return (
    <a href="/" aria-label="Exportara" className={showName ? "mark brandName" : "mark"}>
      <i aria-hidden="true" />
      {showName && <span>Exportara</span>}
    </a>
  );
}
