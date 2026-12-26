import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { Chip, IEye, IPlay, IRefresh, IUsers, Person } from "../../ui";
import { ChatPanel } from "./ChatPanel";
import { HostControls } from "./HostControls";
import { InviteStrip } from "./InviteStrip";
import { describeLobby } from "./describeLobby";
import { LobbyStatus } from "./LobbyStatus";
import { ParticipantRow } from "./ParticipantRow";
import { RoomLayout } from "./RoomLayout";
import { RoomSection } from "./RoomSection";
import { RoomSettings } from "./RoomSettings";
import { SeatBadges } from "./SeatBadges";
import { unmetStartConditions } from "./roomRules";
import type { RoomConnection } from "./roomSocket";
import { isStartInProgress, type ReceivedStartStatus } from "./startStatus";
import styles from "./RoomLobby.module.css";
import type {
  ChatMessageEnvelope,
  RoomErrorEnvelope,
  RoomResource,
  RoomStateSnapshot,
} from "./rooms-types";

export interface RoomLobbyProps {
  snapshot: RoomStateSnapshot;
  userId: string | null;
  connection: RoomConnection | null;
  /** The room's socket is up. While it is not, the status card says so. */
  connected: boolean;
  /** Present only for the host (`room-rest-api.md` §4) — the invite link is built from it. */
  inviteCode?: string;
  visibility?: RoomResource["visibility"];
  /** From the room resource (`room-rest-api.md` §4) — the snapshot carries neither. */
  minPlayers: number;
  maxPlayers: number;
  chatMessages: ChatMessageEnvelope["payload"][];
  lastError: RoomErrorEnvelope["payload"] | null;
  /** What the last `START_GAME` is doing — shown to every participant. */
  startStatus?: ReceivedStartStatus | null;
  /** The game has started and is loading behind the lobby, which stays until it can be shown. */
  opening?: boolean;
  onShareInvite: () => void;
}

/**
 * The rows the list keeps while it fills up, so that a player who joins takes an open seat's place
 * and moves nothing. A game that takes sixty players needs no sixty rows.
 */
const MIN_ROWS = 6;

function openSeatCount(seated: number, maxPlayers: number): number {
  const free = Math.max(maxPlayers - seated, 0);
  return Math.min(free, Math.max(MIN_ROWS - seated, 1));
}

function OpenSeat() {
  return (
    <div className={styles.open}>
      <Person name="?" size="sm" />
      <Text color="secondary">Open seat</Text>
    </div>
  );
}

/**
 * VW-RLOBBY-001...006, 009, 011...014, 018, 019. Everything shown is read off the
 * `ROOM_STATE`-derived snapshot; every action is a command whose outcome returns as an event. Start
 * is disabled, with the reasons in the status card, until the conditions above hold (FR-TEAM-009);
 * a Switch is offered only while the target role has a free slot (VW-RLOBBY-012, 013).
 *
 * Nothing here appears above something else: what changes does so inside a part that is always on
 * the screen, and lists that grow come last.
 */
export function RoomLobby({
  snapshot,
  userId,
  connection,
  connected,
  inviteCode,
  visibility,
  minPlayers,
  maxPlayers,
  chatMessages,
  lastError,
  startStatus = null,
  opening = false,
  onShareInvite,
}: RoomLobbyProps) {
  const isHost = userId === snapshot.hostId;
  const me = snapshot.players.find((player) => player.playerId === userId);
  const isSpectator = snapshot.spectators.some((spectator) => spectator.playerId === userId);
  const seated = snapshot.players.length + snapshot.aiPlayers.length;
  const playerSlotFree = seated < maxPlayers;
  const spectatorSlotFree = snapshot.spectators.length < snapshot.spectatorCapacity;
  const running = !opening && isStartInProgress(startStatus) ? startStatus : null;
  const starting = opening || running !== null;
  const canStart = unmetStartConditions(snapshot, minPlayers).length === 0;
  const kick = (playerId: string) => {
    connection?.sendHostCommand("KICK_PLAYER", { playerId });
  };

  const action = isHost ? (
    <Button
      label="Start game"
      variant="primary"
      icon={<IPlay />}
      isDisabled={!canStart || starting}
      onClick={() => {
        connection?.sendHostCommand("START_GAME");
      }}
    />
  ) : (
    me && (
      <Switch
        label="I am ready"
        value={me.ready}
        isDisabled={starting}
        onChange={(ready) => {
          connection?.sendMemberCommand("TOGGLE_READY", { ready });
        }}
      />
    )
  );

  return (
    <RoomLayout
      main={
        <>
          <LobbyStatus
            status={describeLobby({
              snapshot,
              userId,
              minPlayers,
              connected,
              startStatus,
              opening,
              lastError,
            })}
            running={running}
            action={action}
          />

          <RoomSection
            title="Players"
            aside={
              <div className={styles.head}>
                {me && !isHost && snapshot.spectatingEnabled && spectatorSlotFree && (
                  <Button
                    label="Switch to spectator"
                    size="sm"
                    variant="ghost"
                    icon={<IEye size={14} />}
                    isDisabled={starting}
                    onClick={() => {
                      connection?.sendMemberCommand("SWITCH_TO_SPECTATOR");
                    }}
                  />
                )}
                {isSpectator && playerSlotFree && (
                  <Button
                    label="Switch to player"
                    size="sm"
                    variant="ghost"
                    icon={<IRefresh size={14} />}
                    isDisabled={starting}
                    onClick={() => {
                      connection?.sendMemberCommand("SWITCH_TO_PLAYER");
                    }}
                  />
                )}
                <Chip icon={<IUsers size={14} />}>{`${String(seated)}/${String(maxPlayers)}`}</Chip>
              </div>
            }
          >
            {isHost && (
              <InviteStrip
                roomId={snapshot.roomId}
                inviteCode={inviteCode}
                onShareInvite={onShareInvite}
              />
            )}
            <div className={styles.rows}>
              <ul aria-label="Players" className={styles.seats}>
                {snapshot.players.map((entry) => (
                  <ParticipantRow
                    key={entry.playerId}
                    name={entry.username}
                    you={entry.playerId === userId}
                    badges={
                      <SeatBadges
                        player={entry}
                        isHost={entry.playerId === snapshot.hostId}
                        disconnected={snapshot.disconnectedPlayers.some(
                          (held) => held.playerId === entry.playerId,
                        )}
                      />
                    }
                    actions={
                      isHost && entry.playerId !== userId ? (
                        <HostControls
                          name={entry.username}
                          onTransfer={() => {
                            connection?.sendHostCommand("TRANSFER_HOST", {
                              newHostId: entry.playerId,
                            });
                          }}
                          onKick={() => {
                            kick(entry.playerId);
                          }}
                        />
                      ) : undefined
                    }
                  />
                ))}
              </ul>
              {playerSlotFree && (
                <div className={styles.seats}>
                  {Array.from({ length: openSeatCount(seated, maxPlayers) }, (_, index) => (
                    <OpenSeat key={index} />
                  ))}
                </div>
              )}
            </div>
          </RoomSection>

          {snapshot.spectatingEnabled && (
            <RoomSection
              title="Spectators"
              aside={
                <Chip
                  icon={<IEye size={14} />}
                >{`${String(snapshot.spectators.length)}/${String(snapshot.spectatorCapacity)}`}</Chip>
              }
            >
              {snapshot.spectators.length === 0 ? (
                <div className={styles.seats}>
                  <div className={styles.open}>
                    <Text color="secondary">Nobody is watching yet.</Text>
                  </div>
                </div>
              ) : (
                <ul aria-label="Spectators" className={styles.seats}>
                  {snapshot.spectators.map((entry) => (
                    <ParticipantRow
                      key={entry.playerId}
                      name={entry.username}
                      you={entry.playerId === userId}
                      actions={
                        isHost ? (
                          <HostControls
                            name={entry.username}
                            onKick={() => {
                              kick(entry.playerId);
                            }}
                          />
                        ) : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </RoomSection>
          )}
        </>
      }
      aside={
        <div className={styles.side}>
          <ChatPanel
            snapshot={snapshot}
            userId={userId}
            messages={chatMessages}
            connection={connection}
          />
          <RoomSettings snapshot={snapshot} visibility={visibility} />
        </div>
      }
    />
  );
}
