fetch("./graph-data.json")
  .then(response => response.json())
  .then(rows => {

    const nodes = new Map();
    const edges = [];
    const imageBase = new URL("../img/", window.location.href).href;


    rows.forEach((r, i) => {

      if (r.parentImg) {
        console.log("Page:", window.location.href);
        console.log("Image base:", imageBase);
        console.log("Image:", new URL(r.parentImg, imageBase).href);
        console.log(r.parentImg)
        r.parentImg = new URL(r.parentImg, imageBase).href;
        console.log(r.parentImg)

      }

      nodes.set(r.parentNode, {
        data: {
          id: r.parentNode,
          image: r.parentImg
        }
      });

      // Only create an edge if childNode exists
      if (r.childNode?.trim()) {
        edges.push({
          data: {
            id: `e${i}`,
            source: r.parentNode,
            target: r.childNode,
            label: r.edgeText || ""
          }
        });
      }
    });

    // Validate child nodes
    rows.forEach(r => {
      if (r.childNode == null || r.childNode === "") return;

      if (!nodes.has(r.childNode)) {
        throw new Error(`Missing parentNode: ${r.childNode}`);
      }
    });

    cytoscape({
      container: document.getElementById("cy"),

      elements: [
        ...nodes.values(),
        ...edges
      ],

      style: [
        {
          selector: "node",
          style: {
            "shape": "rectangle",
            "background-image": "data(image)",
            "background-fit": "contain",
            "background-opacity": 0,
            "width": 100,
            "height": 100,

            "label": "data(id)",
            "text-valign": "bottom",
            "font-size": 12,

            // White background behind node label
            "text-background-color": "#ffffff",
            "text-background-opacity": 1,
            "text-background-padding": 4,
            "text-background-shape": "rectangle",
            "text-margin-y": 12
          }
        },
        {
          selector: "edge",
          style: {
            "curve-style": "bezier",
            "target-arrow-shape": "triangle",
            "target-arrow-color": "#888",
            "line-color": "#888",
            "width": 2,
            "label": "data(label)",
            "font-size": 10,
            "text-background-color": "#ffffff",
            "text-background-opacity": 1,
            "text-background-padding": 3
          }
        }
      ],

    layout: {
      name: "cose",
      animate: true,
      randomize: true,

      nodeRepulsion: 12000,
      idealEdgeLength: 200,
      edgeElasticity: 100,
      nestingFactor: 1.2,
      gravity: 0.15,

      numIter: 2000,
      padding: 50
    },

      minZoom: 0.1,
      maxZoom: 3
    });
  // cytoscape.use(cytoscapeFcose);

  })
  .catch(console.error);