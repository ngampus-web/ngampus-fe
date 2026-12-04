import type { CreatorExample } from "@/lib/api/endpoints/content"

/** Published Ngampus examples, used only when the public content API fails.
 * A successful CMS response (including an empty one) always takes precedence.
 */
export const fallbackCreatorExamples: {
  video: CreatorExample[]
  post: CreatorExample[]
} = {
  video: [
    {
      id: "b4635563-0491-4335-b1c2-917a9c57e6d5",
      platform: "tiktok",
      url: "https://www.tiktok.com/@ngampusofc/video/7712824382732684550?lang=id-ID",
      caption: "Contoh video TikTok Ngampus",
    },
  ],
  post: [
    {
      id: "16b7ad42-1f30-428d-b438-57e42cf0e578",
      platform: "x_threads",
      url: "https://www.threads.com/share/GA8btPM1-",
      caption: "Contoh post Threads Ngampus",
    },
  ],
}
