export default function WorkspaceLoading() {
  return (
    <div className="workspace-loading" role="status">
      <span className="sr-only">Loading workspace</span>
      <div className="skeleton skeleton-heading" aria-hidden="true" />
      <div className="skeleton skeleton-description" aria-hidden="true" />
      <div className="skeleton skeleton-panel" aria-hidden="true" />
    </div>
  );
}
