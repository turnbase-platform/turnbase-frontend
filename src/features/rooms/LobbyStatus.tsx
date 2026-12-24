import { useEffect, useState, type ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { GameStartProgress } from "./GameStartProgress";
import type { LobbyStatusText } from "./describeLobby";
import { describeStartTime, type ReceivedStartStatus } from "./startStatus";
import styles from "./LobbyStatus.module.css";

/** Ticks on its own, so that only this line renders again, and outside the live region. */
function StartTime({ status }: { status: ReceivedStartStatus }) {
  const [now, setNow] = useState(status.receivedAt);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return <Text color="secondary">{describeStartTime(status, now)}</Text>;
}

/**
 * The lobby's top card: what the room is waiting for, the viewer's one action beside it, and the
 * steps of a start. It is always there and keeps its height whatever it says (VW-RLOBBY-019).
 */
export function LobbyStatus({
  status,
  running,
  action,
}: {
  status: LobbyStatusText;
  /** The start under way, whose time is counted; `null` when there is none to count. */
  running: ReceivedStartStatus | null;
  /** Start game for the host, readiness for a player, nothing for a spectator. */
  action?: ReactNode;
}) {
  return (
    <Card padding={5} elevation="med">
      <section aria-label="Room status" className={styles.card} data-tone={status.tone}>
        <div className={styles.top}>
          <div className={styles.text}>
            <div aria-live="polite">
              <Heading level={2} className={styles.title}>
                {status.title}
              </Heading>
              {status.detail.map((line) => (
                <div key={line}>
                  <Text color="secondary">{line}</Text>
                </div>
              ))}
            </div>
            {running && <StartTime status={running} />}
          </div>
          {action && <div className={styles.action}>{action}</div>}
        </div>
        <GameStartProgress step={status.step} />
      </section>
    </Card>
  );
}
