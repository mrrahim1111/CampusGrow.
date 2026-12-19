import { redirect } from "next/navigation";

export default function AssessmentsRedirectPage() {
  redirect("/studio?tab=assessments");
}
