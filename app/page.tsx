// export const instant = false;
import { redirect } from "next/navigation";

export const instant = false;
export default function Home() {
  redirect("/dashboard");
}