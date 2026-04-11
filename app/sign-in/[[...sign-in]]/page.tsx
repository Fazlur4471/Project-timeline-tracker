import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mesh-light px-4 py-12 dark:bg-mesh-dark">
      <SignIn />
    </div>
  );
}
