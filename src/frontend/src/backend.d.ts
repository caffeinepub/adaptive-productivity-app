import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ProductivitySession {
    actualWorkDuration: bigint;
    plannedWorkDuration: bigint;
    energyLevel: bigint;
    completed: boolean;
    distractionCount: bigint;
    timestamp: bigint;
    breakDuration: bigint;
    timeOfDay: string;
}
export interface backendInterface {
    clearSessions(): Promise<void>;
    getSessions(): Promise<Array<ProductivitySession>>;
    saveSession(session: ProductivitySession): Promise<void>;
}
