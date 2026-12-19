"use client";

import { FiMessageCircle } from "@react-icons/all-files/fi/FiMessageCircle";
import { useState } from "react";

import { ChatFloatingWindow } from "@/components/chat/ChatFloatingWindow";

import styles from "./ChatFloatingWidget.module.css";

export function ChatFloatingWidget() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.container}>
      <ChatFloatingWindow isOpen={isOpen} onClose={() => setIsOpen(false)} />
      <button
        type="button"
        className={`${styles.button} ${isOpen ? styles.buttonHidden : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close chat assistant" : "Open chat assistant"}
      >
        {/* A chat glyph, not the cartoon avatar: the avatar is for people
            only (guidelines § 3). */}
        <FiMessageCircle className={styles.icon} aria-hidden="true" />
      </button>
    </div>
  );
}
