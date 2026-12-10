// Payment provider integration is intentionally disabled until its signature scheme,
// transaction lookup, exact amount/currency and replay protection are implemented.
type Request = { method?: string }
type Response = { status: (code: number) => Response; json: (body: unknown) => void }

export default function handler(req: Request, res: Response) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST talab qilinadi.' })
  return res.status(503).json({ error: 'To‘lov provayderi hali sozlanmagan.' })
}

