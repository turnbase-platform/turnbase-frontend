import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { ICheck } from "../../ui";
import { START_STEPS } from "./startStatus";
import styles from "./GameStartProgress.module.css";

/**
 * VW-RLOBBY-018. The steps of a game start, always in the same place: before a start they say what
 * will happen, and during one which part of it is happening.
 */
export function GameStartProgress({ step }: { step: number | null }) {
  return (
    <ol aria-label="Game start progress" className={styles.steps}>
      {START_STEPS.map((name, index) => {
        const state = step === null || index > step ? "ahead" : index === step ? "current" : "done";
        return (
          <li
            key={name}
            className={styles.step}
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className={styles.mark}>
              {state === "done" && <ICheck size={18} className={styles.tick} />}
              {state === "current" && <Spinner size="md" aria-label="Starting the game" />}
              {state === "ahead" && <span className={styles.dot} />}
            </span>
            <Text type="supporting" color={state === "current" ? undefined : "secondary"}>
              {name}
            </Text>
          </li>
        );
      })}
    </ol>
  );
}
