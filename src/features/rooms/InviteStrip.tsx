import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { ICopy } from "../../ui";
import { InviteFriendsButton } from "./InviteFriendsButton";
import styles from "./InviteStrip.module.css";

/** VW-RLOBBY-005, 006: the host's ways to fill the open seats, next to those seats. */
export function InviteStrip({
  roomId,
  inviteCode,
  onShareInvite,
}: {
  roomId: string;
  /** Present only for the host (`room-rest-api.md` §4). */
  inviteCode?: string;
  onShareInvite: () => void;
}) {
  return (
    <div className={styles.strip}>
      {inviteCode && (
        <div>
          <Text type="supporting" color="secondary">
            Room code
          </Text>
          <div className={styles.code}>{inviteCode}</div>
        </div>
      )}
      <div className={styles.buttons}>
        {inviteCode && (
          <Button label="Copy link" variant="secondary" icon={<ICopy />} onClick={onShareInvite} />
        )}
        <InviteFriendsButton roomId={roomId} />
      </div>
    </div>
  );
}
