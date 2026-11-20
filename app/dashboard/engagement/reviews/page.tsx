import Reviews from "./Reviews";
import { getDashboardReviews } from "@/actions/reviews";

export const dynamic = "force-dynamic";



export default async function Page () {
    const { data, canReply } = await getDashboardReviews()
    return <Reviews title='Reviews' reviews={data} canReply={canReply} />
}