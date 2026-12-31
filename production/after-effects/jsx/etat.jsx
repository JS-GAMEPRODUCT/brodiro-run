var names=[];for(var i=1;i<=app.project.numItems;i++)names.push(app.project.item(i).name);var d=null;try{d=app.project.dirty;}catch(e){}
return {version:app.version,fichier:app.project.file?app.project.file.fsName:null,elements:app.project.numItems,noms:names,modifie:d,revision:app.project.revision,file_rendu:app.project.renderQueue.numItems};
