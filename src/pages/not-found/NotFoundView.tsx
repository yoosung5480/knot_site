import { Link } from "react-router";
import type { NotFoundModel } from "./types";
import styles from "./NotFound.module.css";

export function NotFoundView({ model }: { model: NotFoundModel }) {
  return (
    <section className={styles.page}>
      <h1>{model.title}</h1>
      <Link to={model.homePath}>{model.homeLabel}</Link>
    </section>
  );
}
