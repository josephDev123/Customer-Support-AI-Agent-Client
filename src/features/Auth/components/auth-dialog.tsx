import { useState } from "react"
import { Button } from "@/components/ui/button"
import { SignInForm } from "@/features/Auth/components/sign-in-form"
import { SignUpForm } from "@/features/Auth/components/sign-up-form"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/features/Auth/components/ui/dialog"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/features/Auth/components/ui/tabs"
import type {
  SignInValues,
  SignUpValues,
} from "@/features/Auth/schemas/auth-schema"
import { cn } from "@/lib/utils"
export type AuthTab = "sign-in" | "sign-up"

export type AuthDialogProps = {
  defaultTab?: AuthTab
  triggerLabel?: string
  triggerClassName?: string
  onSignIn?: (values: SignInValues) => Promise<void> | void
  onSignUp?: (values: SignUpValues) => Promise<void> | void
  onAuthSuccess?: (tab: AuthTab, values: SignInValues | SignUpValues) => void
}

export function AuthDialog({
  defaultTab = "sign-up",
  triggerLabel = "Sign up",
  triggerClassName,
  onSignIn,
  onSignUp,
  onAuthSuccess,
}: AuthDialogProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<AuthTab>(defaultTab)

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) {
      setActiveTab(defaultTab)
    }
  }

  const handleTabChange = (value: string) => {
    if (value === "sign-in" || value === "sign-up") {
      setActiveTab(value)
    }
  }

  const isSignUp = activeTab === "sign-up"

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="default"
            className={cn("px-2.5 whitespace-nowrap sm:px-3", triggerClassName)}
          />
        }
      >
        {triggerLabel}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isSignUp ? "Create your account" : "Welcome back"}
          </DialogTitle>
          <DialogDescription>
            {isSignUp
              ? "Enter your details below to get started with support."
              : "Sign in with your email and password to continue."}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList aria-label="Authentication mode">
            <TabsTrigger value="sign-in">Sign in</TabsTrigger>
            <TabsTrigger value="sign-up">Sign up</TabsTrigger>
          </TabsList>

          <TabsContent value="sign-in">
            <SignInForm
              onSubmit={onSignIn}
              onSuccess={(values) => onAuthSuccess?.("sign-in", values)}
              onSwitchToSignUp={() => setActiveTab("sign-up")}
            />
          </TabsContent>

          <TabsContent value="sign-up">
            <SignUpForm
              onSubmit={onSignUp}
              onSuccess={(values) => onAuthSuccess?.("sign-up", values)}
              onSwitchToSignIn={() => setActiveTab("sign-in")}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
