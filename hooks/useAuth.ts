"use client"

import { authClient } from "@/auth-client" 
import useAlert from "./useAlert"
import Routes from "@/Routes"
import { useRouter } from "next/navigation"
import { NEXT_PUBLIC_BASE_URL } from "@/constants"
import { track } from "@/lib/track";



export function useAuth () {

    const { 
        data,
        isPending,
        error,
        refetch: refetchUser
    } = authClient.useSession() 
    const {setAlert} = useAlert()
    const router = useRouter()

    return ({
        user: data?.user,
        isPending,
        error,
        refetchUser,
        loginWithSocial: async (type: 'google' | 'facebook' | 'twitter', role?: string) => {
            try {
                track('social_auth_start', { label: type })
                const { data: res, error } = await authClient.signIn.social({
                    provider: type,
                    role,
                    newUserCallbackURL: Routes.dashboard["account management"]["account information"],
                    callbackURL: Routes.home,
                })
                if (error) throw new Error(error.message)
                else {
                    await refetchUser()
                    return
                }
            }
            catch(err: any) {
                return setAlert(err.message, 'error')
            }
        },
        logOut: async () => {
            try {
                const {data, error} = await authClient.signOut({
                fetchOptions: {
                    onSuccess: () => {
                    router.push(Routes.login);
                    },
                },
                })
                if (error) throw new Error(error.message)
                if (data && data.success) {
                    setAlert(`Have a lovely day buddy!`, 'info')
                }
                return
            }
            catch(err: any) {
                return setAlert(err.message, 'error')
            }
        },
        emailSignin: async (data: {email: string, password: string, remember: boolean}) => {
            try {
                const {data: res, error} = await authClient.signIn.email({
                    email: data.email,
                    password: data.password,
                    rememberMe: data.remember,
                    callbackURL: Routes.home,
                });
                if (error) throw new Error(error.message)
                // Two-factor on: hand the code step back to the form.
                if (res?.twoFactor) return { twoFactor: res.twoFactor }
                if (res && res.user) {
                    track('login', { method: 'email' })
                    setAlert(`welcome back ${res.user?.name.split(' ')[0]}`, 'success')
                }
                return
            }
            catch(err: any) {
                return setAlert(err.message || 'server error', 'error')
            }
        },
        emailSignup: async (data: {email: string, password: string, fullName: string, username?: string, role: string, setConfirmEmail: any}) => {
            try {
                const { data: res, error } = await authClient.signUp.email({
                    name: data.fullName,
                    email: data.email,
                    password: data.password,
                    username: data.username || undefined,
                    role: data.role,
                    callbackURL: Routes.dashboard["account management"]["account information"]
                })
                if (error) throw new Error(error.message)
                track('sign_up', { method: 'email', label: data.role })
                return data.setConfirmEmail(true)
            }
            catch(err: any) {
                return setAlert(err.message, 'error')
            }
        },
        linkEmailPassword: async (data: { email: string; password: string }) => {
            try {
                const { error } = await authClient.signIn.email({
                email: data.email,
                password: data.password,
                callbackURL: Routes.dashboard["account management"]["account information"],
                })

                if (error) throw new Error(error.message)

                await refetchUser()
                setAlert("Password account linked successfully", "success")

            } catch (err: any) {
                setAlert(err.message, "error")
            }
            },
        unlinkAccount: async (provider: string | any) => {
            try {
                const { error } = await authClient.unlinkAccount({ providerId: provider })
                if (error) throw new Error(error.message)
                setAlert(`${provider} disconnected`, "success")
            } catch (err: any) {
                setAlert(err.message, "error")
            }
            },
        resetPasswordRequest: async (email: string) => {
            try {
                const { data, error } = await authClient.requestPasswordReset({
                    email,
                    redirectTo: `${NEXT_PUBLIC_BASE_URL}/${Routes.resetPassword}/new`,
                })
                if (error) throw new Error(error.message)
                if (data && data.status) {
                    setAlert(`we sent a reset password link to your email`, 'success')
                }
                return
            }
            catch(err: any) {
                return setAlert(err.message, 'error')
            }
        },
        resetPasswordConfirm: async (data: {newPassword: string, token: string}) => {
            try {
                const { data: res, error } = await authClient.resetPassword({
                    newPassword: data.newPassword,
                    token: data.token
                })
                if (error) throw new Error(error.message)
                if (res && res.status) {
                    setAlert(`Your password is successfuly reset`, 'success')
                    router.push(Routes.login)
                }
                return
            }
            catch(err: any) {
                return setAlert(err.message, 'error')
            }
        },
        listAccounts: async () => {
            return await authClient.listAccounts()
        }
    })
}