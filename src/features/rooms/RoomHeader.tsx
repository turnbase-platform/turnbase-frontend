import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Chip, GameCover, IArrow, ILogout } from "../../ui";
import type { RoomResource } from "./rooms-types";
import { describeVisibility } from "./visibility";
import styles from "./RoomHeader.module.css";

/** The room screen's title block: the way back and out, the game's cover and name, and what to know at a glance. */
export function RoomHeader({
  gameId,
  gameName,
  visibility,
  leaveDisabled = false,
  onLeave,
}: {
  gameId: string;
  gameName: string;
  visibility?: RoomResource["visibility"];
  leaveDisabled?: boolean;
  onLeave: () => void;
}) {
  const who = visibility ? describeVisibility(visibility) : null;
  return (
    <header className={styles.head}>
      <div className={styles.bar}>
        <Link href="/rooms">
          <span className={styles.back}>
            <IArrow size={16} className={styles.backIcon} />
            Rooms
          </span>
        </Link>
        <Button
          label="Leave room"
          variant="secondary"
          size="sm"
          icon={<ILogout size={14} />}
          isDisabled={leaveDisabled}
          onClick={onLeave}
        />
      </div>
      <div className={styles.title}>
        <GameCover gameId={gameId} className={styles.cover} />
        <div className={styles.text}>
          <Heading level={1} type="display-2">
            {gameName}
          </Heading>
          {who && (
            <div className={styles.chips}>
              <Chip icon={who.icon}>{who.label}</Chip>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
