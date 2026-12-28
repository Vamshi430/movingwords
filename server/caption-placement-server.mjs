import {aiRoute} from './ai-route.mjs';
import {generatePlacement,validatePlacement} from '../editor/sarvam-api.mjs';
// The request to Sarvam and the check of its reply live in editor/sarvam-api.mjs, shared with the browser.
export {generatePlacement,validatePlacement};
export const captionPlacementRoute=({key,generate=generatePlacement,guard=null})=>aiRoute({key,generate,guard,name:'caption placement'});
