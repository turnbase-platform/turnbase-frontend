import { Banner } from "@astryxdesign/core/Banner";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { RoomGame } from "./RoomGame";
import { RoomHeader } from "./RoomHeader";
import { RoomLobby } from "./RoomLobby";
import type { RoomSession } from "./useRoomSession";
import styles from "./RoomSessionView.module.css";

const CLOSED_TEXT = "This room has been closed.";

/** The joined room: the end notice, and the lobby, the game or both while it loads. */
export function RoomSessionView({ session }: { session: RoomSession }) {
  const { snapshot, connection, connected, ended, game, opening, userId } = session;

  if (ended) {
    return (
      <div className={styles.page}>
        <Banner
          status={ended.kind === "KICKED" ? "warning" : "info"}
          title={ended.kind === "KICKED" ? "The host removed you from this room." : CLOSED_TEXT}
        />
        <Link href="/rooms">Browse active rooms</Link>
      </div>
    );
  }

  // A game on screen owns the window: no page, header around it (`immersive-room.md`).
  // While it loads it is already mounted behind the lobby, in the place it keeps: moving the frame
  // in the tree would load the game a second time.
  const inGame = snapshot && connection && game;
  return (
    <>
      {(!inGame || opening) && (
        <div className={styles.page}>
          {snapshot && (
            <RoomHeader
              gameId={session.gameId}
              gameName={snapshot.gameName}
              visibility={session.visibility}
              // The game screen asks before a player leaves a game (VW-RGAME-012), so not from here.
              leaveDisabled={opening}
              onLeave={session.leave}
            />
          )}
          {snapshot ? (
            <RoomLobby
              snapshot={snapshot}
              userId={userId}
              connection={connection}
              connected={connected}
              inviteCode={session.inviteCode}
              visibility={session.visibility}
              minPlayers={session.minPlayers}
              maxPlayers={session.maxPlayers}
              chatMessages={session.chatMessages}
              lastError={session.lastError}
              startStatus={session.startStatus}
              opening={opening}
              onShareInvite={session.shareInvite}
            />
          ) : (
            <Text>Loading the room...</Text>
          )}
        </div>
      )}
      {inGame && (
        <RoomGame
          snapshot={snapshot}
          game={game}
          opening={opening}
          onOpened={session.gameOpened}
          userId={userId}
          connection={connection}
          visibility={session.visibility}
          connected={connected}
          gameStalled={session.gameStalled}
          chatMessages={session.chatMessages}
          onLeave={session.leave}
          onReturnToLobby={session.returnToLobby}
        />
      )}
    </>
  );
}
