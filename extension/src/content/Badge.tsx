import { EXTENSION_NAME } from "@/utils/constants";

export function Badge(): React.ReactElement {
  return (
    <div className="btk-badge" role="status">
      <span className="btk-badge__icon" aria-hidden="true">
        🤖
      </span>
      <span className="btk-badge__text">{EXTENSION_NAME} Ready</span>
    </div>
  );
}
