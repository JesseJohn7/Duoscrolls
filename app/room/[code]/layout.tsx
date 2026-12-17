import { ScheduleGate } from "@/components/Schedule";

export default function RoomLayout({ children }: { children: React.ReactNode }) {
  return <ScheduleGate>{children}</ScheduleGate>;
}