let savedPositions = {};
let cy;

let layout_cose = {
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
    };

let style = [
    {
      selector: "node",
      style: {
        "shape": "rectangle",
        "background-image": "data(image)",
        "background-fit": "contain",
        "background-opacity": 0,
        width: 66,
        height: 100,
        "label": "data(label)",
        'text-wrap': 'wrap',
        "text-valign": "bottom",
        "font-size": 11,

        // White background behind node label
        "text-background-color": "#ffffff",
        "text-background-opacity": 1,
        "text-background-padding": 4,
        "text-background-shape": "rectangle",
        "text-margin-y": 12
      }
    },
    {
      selector: 'node[medium = "Music_album"], [medium = "Board_game"]',
      style: { height: 80, width: 80 }
    },
    {
      selector: 'node[medium = "Video_game"]',
      style: { height: 100, width: 75 }
    },
    {
      selector: ':parent',
      style: {
        'shape': 'round-rectangle',
        'background-color': '#93c5fd',
        'background-opacity': 0.4,
        "background-image": null,
        'padding': 40,
        'label': 'data(label)',
        'color': '#1d7a39',
        'font-size': 16,
        'font-weight': 'bold',
        'text-valign': 'top',
        'text-halign': 'center',
        'text-margin-y': 30,
        "text-background-opacity": 0,
        'z-index': 0
      }
    },
    {
      selector: "edge",
      style: {
        "curve-style": "bezier",
        "target-arrow-shape": "triangle",
        'source-arrow-shape': 'none',
        "target-arrow-color": "#888",
        "line-color": "#888",
        "width": 2,
        'text-wrap': 'wrap',
        "label": "data(label)",
        "font-size": 10,
        "text-background-color": "#ffffff",
        "text-background-opacity": 1,
        "text-background-padding": 3
      }
    },
    {
      selector: 'edge[?isBidirectional]',
      style: {
        'source-arrow-shape': 'triangle'
      }
    }
  ];


Promise.all([
    fetch("./graph-data.json").then(r => r.json()),
    fetch("./graph-saved-positions.json").then(r => r.json())
])
.then(([rows, positions]) => {

    savedPositions = positions;

    const nodes = new Map();
    const edges = [];
    const imageBase = new URL("../img/", window.location.href).href;

    rows.forEach((r, i) => {

      if (r.parentImg) {
        r.parentImg = new URL(r.parentImg, imageBase).href;
      }

      // Create group only once
      if (!nodes.has(r.Group) && r.Group != null) {
        nodes.set(r.Group, {
          data: {
            id: "Group:" + r.Group,
            label: r.Group
          }
        });
      }

        nodes.set(r.parentNode, {
          data: {
            id: r.parentNode,
          image: r.parentImg,
          medium: r.Medium,
          label: r.parentNode.replace(/\\n/g, '\n'),
          parent: "Group:" + r.Group
        }
      });

      // Only create an edge if childNode exists
      if (r.childNode?.trim()) {
        edges.push({
          data: {
            id: `e${i}`,
            source: r.parentNode,
            target: r.childNode,
            label: r.edgeText.replace(/\\n/g, '\n') || "",
            isBidirectional: r.isBidirectional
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

    const elements = [
      ...nodes.values(),
      ...edges
    ];

    initializeGraph(elements);
});
    

function initializeGraph(elements) {

    cy = cytoscape({
        container: document.getElementById('cy'),

        elements: elements,

        style: style,

        layout: {
            name: 'preset'
        },

        minZoom: 0.5,
        maxZoom: 2,
        wheelSensitivity: 0.2
    });

    // Restore saved positions
    cy.nodes().forEach(node => {
        const pos = savedPositions[node.id()];

        if (pos) {
            node.position(pos);
        }
    });

    // Build fixed-node constraints
    const fixedNodes = cy.nodes()
        .filter(node => savedPositions[node.id()])
        .map(node => ({
            nodeId: node.id(),
            position: savedPositions[node.id()]
        }));

    // Run fCoSE
    cy.layout({
        name: 'fcose',
        quality: 'default',
        animate: true,
        fit: false,

        fixedNodeConstraint: fixedNodes
    }).run();

    // Initial viewport
    cy.zoom(1)
    cy.pan({x: -520, y: -630})

    // Initial state
    updateBorderColors(borderToggle.checked);

}

// Panel

const panel = document.getElementById('control-panel');
const openButton = document.getElementById('panel-toggle');
const closeButton = document.getElementById('panel-close');

openButton.addEventListener('click', () => {
    panel.classList.add('open');
});

closeButton.addEventListener('click', () => {
    panel.classList.remove('open');
});

// Border colors

const borderToggle = document.getElementById(
    'toggle-border-colors'
);

function updateBorderColors(enabled) {

    if (enabled) {
        cy.nodes().forEach(node => {

            if (!node.data("id").startsWith("Group:")) {
              const color = getBorderColor(node);

              node.style({
                  'border-color': color,
                  'border-width': 3
              });
          }
        });
    } else {
        cy.nodes().style({
            'border-width': 0
        });
    }
}

const mediumColors = {
    Animation: '#4269d0', 
    Film: '#efb118',
    Manga: '#ff725c',
    Novel: '#6cc5b0',
    Board_game: '#3ca951',
    Video_game: '#ff8ab7',
    Live_action_series: '#a463f2',
    Music_album: '#97bbf5' // #9c6b4e, #9498a0
};

function getBorderColor(node) {

    const type = node.data('medium');

    return mediumColors[type] || '#888888';
}

borderToggle.addEventListener('change', event => {
    updateBorderColors(event.target.checked);
});

// Medium legend

const legend = document.getElementById("medium-legend");
const toggleMediumColors = document.getElementById("toggle-border-colors");

legend.innerHTML = Object.entries(mediumColors)
  .map(([label, color]) => `
    <div class="legend-item">
      <span class="legend-color"
            style="background-color: ${color}"></span>
      <span>${label.replaceAll("_", ' ')}</span>
    </div>
  `)
  .join("");

toggleMediumColors.addEventListener("change", () => {
  legend.style.display = toggleMediumColors.checked ? "block" : "none";
});

legend.style.display = toggleMediumColors.checked ? "block" : "none";