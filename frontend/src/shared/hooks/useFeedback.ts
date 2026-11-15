import { useState } from "react";
import { errorMessage } from "../lib/errorMessage";

export function useFeedback() {
  const [message, setMessage] = useState("");

  async function perform(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      setMessage(success);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  return { message, setMessage, perform };
}
