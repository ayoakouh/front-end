type Props = { error: string | null; success: string | null
}

export default function AuthStatus({ error, success }: Props) {
  if (!error && !success) return null

  return (
    <>
      {error && ( <p className="text-sm text-red-400 mt-4">{error}</p> )}
      {success && ( <p className="text-sm text-green-400 mt-4">{success}</p>)}
    </>
  )
}