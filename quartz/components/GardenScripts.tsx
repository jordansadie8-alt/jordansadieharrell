import { QuartzComponent, QuartzComponentConstructor } from "./types"
// @ts-ignore
import script from "./scripts/garden.inline"

// Renders nothing; ships the site-wide behaviours (PDF readers, work protection).
const GardenScripts: QuartzComponent = () => null
GardenScripts.afterDOMLoaded = script
export default (() => GardenScripts) satisfies QuartzComponentConstructor
