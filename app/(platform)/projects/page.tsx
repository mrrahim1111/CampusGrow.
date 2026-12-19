import { redirect } from "next/navigation";

export default function ProjectsRedirectPage() {
  redirect("/studio?tab=projects");
}
