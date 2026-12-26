"use client";

import { useSyncExternalStore } from "react";

/** 画面の準備が終わったか。終わる前に選んだファイルは受け取れないため、それまで選べないようにする */
export function usePrepared() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
