import { useEffect, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { CardPage } from "../../ui";
import { InviteCard } from "./InviteCard";
import { ENTRY_SLOW_MS } from "./startStatus";
import type { RoomEntry } from "./useRoomEntry";
import styles from "./RoomEntryView.module.css";

const UNAVAILABLE =
  "This room is closed, or has no role available to you: it is full and cannot be spectated.";

/** Whoever reloads while the game starts waits here until the start is over; say so (VW-RLOBBY-018). */
function Entering() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSlow(true);
    }, ENTRY_SLOW_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <div className={styles.status} aria-live="polite">
      <Text>Entering the room...</Text>
      {slow && (
        <>
          <Spinner size="lg" aria-label="Waiting for the room" />
          <Text color="secondary">
            The room is busy, probably starting its game. You will enter automatically as soon as it
            is free.
          </Text>
        </>
      )}
    </div>
  );
}

/** The `/rooms/:id` screens before a seat is held: resolving, unavailable, and the role prompt. */
export function RoomEntryView({ entry }: { entry: RoomEntry }) {
  const { entry: state, failure, enrol } = entry;

  if (state.status === "resolving") {
    return <Entering />;
  }
  if (state.status === "unavailable") {
    return (
      <CardPage title="Room unavailable">
        <Banner status="error" title={UNAVAILABLE} />
        <Link href="/rooms">Browse active rooms</Link>
      </CardPage>
    );
  }
  if (state.status === "prompt") {
    return <InviteCard room={state.room} failure={failure} onEnter={enrol} />;
  }
  return null;
}
