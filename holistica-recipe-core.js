(function(g){'use strict';
function apply(r){const a=g.HolisticaRecipeData?.[r.id];if(!a||JSON.stringify(a.sourceIngredients)!==JSON.stringify(r.ing)||String(a.sourceServings)!==String(r.servings))return r;return {...r,...a.values};}
function known(r){return r?._recipeAudit?.status!=='incomplete'&&['cal','p','g','l'].every(k=>r[k]!==null&&Number.isFinite(Number(r[k])));}
g.HolisticaRecipeCore={apply,known};
})(globalThis);
