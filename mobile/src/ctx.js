import { createContext, useContext } from "react";

/* Ngữ cảnh chung của app: người dùng, dữ liệu, điều hướng, toast, hộp xác nhận */
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
