// Compatibility routes share the same authenticated, scoped implementation.
import { GET as list, POST as create } from "@/app/api/crm/[resource]/route"
const context = { params: Promise.resolve({ resource: "opportunities" }) }
export async function GET(request: Request) { return list(request, context) }
export async function POST(request: Request) { return create(request, context) }
