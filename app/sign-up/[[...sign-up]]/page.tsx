import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mesh-light px-4 py-12 dark:bg-mesh-dark">
      <SignUp />
    </div>
  );
}
