import { Badge } from "@astryxdesign/core/Badge";
import { Chip, ICrown } from "../../ui";
import type { RoomPlayer } from "./rooms-types";

/** What a seat says about its player: the host's crown or their readiness, and a dropped connection. */
export function SeatBadges({
  player,
  isHost,
  disconnected = false,
  showReady = true,
}: {
  player: RoomPlayer;
  isHost: boolean;
  /**
   * The player's connection dropped and the slot is held (`disconnectedPlayers`). Not
   * `!player.connected`: that is also true of somebody who has not opened the room yet, and a first
   * connection is announced to nobody, so the badge would stay after they arrive.
   */
  disconnected?: boolean;
  /** Readiness means nothing once the game has started. */
  showReady?: boolean;
}) {
  return (
    <>
      {isHost ? (
        <Chip icon={<ICrown size={14} />}>Host</Chip>
      ) : (
        showReady && (
          <Badge
            label={player.ready ? "Ready" : "Not ready"}
            variant={player.ready ? "success" : "warning"}
          />
        )
      )}
      {disconnected && <Badge label="Disconnected" variant="warning" />}
    </>
  );
}
