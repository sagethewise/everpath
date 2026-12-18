// Set faction before rendering to prevent theme flash.
try{document.documentElement.dataset.faction=localStorage.getItem("everpath:faction")==="horde"?"horde":"alliance"}catch(e){document.documentElement.dataset.faction="alliance"}
