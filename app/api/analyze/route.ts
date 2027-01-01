import {runtimeDb} from '../../../lib/admin-auth';
import {handleAnalysis} from '../../../lib/analysis-handler';
export const dynamic='force-dynamic';
export async function POST(request:Request){return handleAnalysis(request,await runtimeDb());}
