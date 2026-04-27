"use client";

import React from 'react';

// Simple ARIA live region for announcing important messages (toasts, errors)
export const LiveAnnouncer: React.FC = () => (
  <div
    id="global-live-announcer"
    aria-live="polite"
    aria-atomic="true"
    className="sr-only"
  />
);

export default LiveAnnouncer;
