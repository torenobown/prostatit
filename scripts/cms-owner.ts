import { getPayload } from "payload";
import config from "../src/payload.config";
import { defaultSiteSettings } from "../src/cms/defaults";

const cms = await getPayload({ config });
try {
  const { totalDocs } = await cms.count({
    collection: "cms-users", where: { role: { equals: "owner" } }, overrideAccess: true,
  });
  if (!totalDocs) {
    const email = process.env.CMS_OWNER_EMAIL;
    const password = process.env.CMS_OWNER_PASSWORD;
    if (!email || !password || password.length < 16) {
      throw new Error("Run npm run cms:env before starting Payload.");
    }
    await cms.create({ collection: "cms-users", data: { email, password, role: "owner" }, overrideAccess: true });
    console.log("Payload owner created");
  }
  const settings = await cms.findGlobal({ slug: "site-settings", overrideAccess: true });
  if (!settings.updatedAt) {
    await cms.updateGlobal({ slug: "site-settings", data: defaultSiteSettings, overrideAccess: true });
  }
} finally {
  await cms.destroy();
}
