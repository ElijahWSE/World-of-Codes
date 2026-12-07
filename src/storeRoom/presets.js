// presets.js — the Store Room's built-in object library (Store Room M3).
//
// Seven decorative objects in the game's decorative-object format (see
// ObjectRenderer.sanitizeObjectConfig), designed alongside the three
// backgrounds and shared by all of them, so placed objects survive a
// background switch. Pure data (isomorphic): the server imports it to check
// that a placed object names a real preset.
//
// `key` is what a placed object stores; `mount` is 'floor' or 'wall';
// `footprint` [w, h] (floor objects only) is the solid rectangle where the
// object meets the floor, centred on its origin and ending at it.
export const PRESETS = [
  {
    "key": "shelf",
    "name": "Oak scrapbook shelf",
    "mount": "floor",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "rect",
        "x": -51,
        "y": -103,
        "w": 102,
        "h": 96,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -47,
        "y": -99,
        "w": 91,
        "h": 87,
        "color": "#C4AA82"
      },
      {
        "type": "rect",
        "x": -47,
        "y": -92,
        "w": 91,
        "h": 3,
        "color": "#B79C78"
      },
      {
        "type": "rect",
        "x": -46,
        "y": -51,
        "w": 90,
        "h": 5,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -39,
        "y": -78,
        "w": 8,
        "h": 25,
        "color": "#518E88"
      },
      {
        "type": "rect",
        "x": -30,
        "y": -82,
        "w": 8,
        "h": 29,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -21,
        "y": -75,
        "w": 9,
        "h": 23,
        "color": "#DD7962"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -10,
            "y": -78
          },
          {
            "x": -3,
            "y": -81
          },
          {
            "x": 7,
            "y": -55
          },
          {
            "x": 0,
            "y": -53
          }
        ],
        "color": "#416D58"
      },
      {
        "type": "rect",
        "x": 15,
        "y": -68,
        "w": 21,
        "h": 15,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": 18,
        "y": -64,
        "w": 15,
        "h": 2,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -37,
        "y": -40,
        "w": 37,
        "h": 20,
        "color": "#518E88"
      },
      {
        "type": "rect",
        "x": -27,
        "y": -34,
        "w": 16,
        "h": 6,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": 8,
        "y": -27,
        "w": 30,
        "h": 7,
        "color": "#DD7962"
      },
      {
        "type": "rect",
        "x": 14,
        "y": -33,
        "w": 24,
        "h": 6,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -53,
        "y": -54,
        "w": 105,
        "h": 5,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -53,
        "y": -49,
        "w": 105,
        "h": 3,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -55,
        "y": -108,
        "w": 110,
        "h": 8,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -55,
        "y": -100,
        "w": 110,
        "h": 4,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -53,
        "y": -98,
        "w": 6,
        "h": 90,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": 47,
        "y": -98,
        "w": 6,
        "h": 90,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -54,
        "y": -19,
        "w": 108,
        "h": 8,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -51,
        "y": -11,
        "w": 8,
        "h": 11,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": 43,
        "y": -11,
        "w": 8,
        "h": 11,
        "color": "#926847"
      }
    ],
    "footprint": [
      100,
      14
    ]
  },
  {
    "key": "jar",
    "name": "Sea-glass memory jar",
    "mount": "floor",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "polygon",
        "points": [
          {
            "x": -15,
            "y": -49
          },
          {
            "x": 15,
            "y": -49
          },
          {
            "x": 15,
            "y": -42
          },
          {
            "x": 24,
            "y": -33
          },
          {
            "x": 24,
            "y": -8
          },
          {
            "x": 17,
            "y": 0
          },
          {
            "x": -17,
            "y": 0
          },
          {
            "x": -24,
            "y": -8
          },
          {
            "x": -24,
            "y": -33
          }
        ],
        "color": "#384943"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -13,
            "y": -46
          },
          {
            "x": 13,
            "y": -46
          },
          {
            "x": 13,
            "y": -41
          },
          {
            "x": 21,
            "y": -32
          },
          {
            "x": 21,
            "y": -8
          },
          {
            "x": 15,
            "y": -3
          },
          {
            "x": -15,
            "y": -3
          },
          {
            "x": -21,
            "y": -8
          },
          {
            "x": -21,
            "y": -32
          }
        ],
        "color": "#9CC6B6"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -19,
            "y": -22
          },
          {
            "x": -7,
            "y": -18
          },
          {
            "x": 3,
            "y": -23
          },
          {
            "x": 20,
            "y": -20
          },
          {
            "x": 20,
            "y": -9
          },
          {
            "x": 14,
            "y": -4
          },
          {
            "x": -15,
            "y": -4
          },
          {
            "x": -19,
            "y": -9
          }
        ],
        "color": "#518E88"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -12,
            "y": -23
          },
          {
            "x": 3,
            "y": -29
          },
          {
            "x": 8,
            "y": -14
          },
          {
            "x": -7,
            "y": -9
          }
        ],
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -9,
        "y": -22,
        "w": 7,
        "h": 2,
        "color": "#C49160"
      },
      {
        "type": "circle",
        "x": 11,
        "y": -12,
        "r": 4,
        "color": "#DD7962"
      },
      {
        "type": "rect",
        "x": -16,
        "y": -49,
        "w": 32,
        "h": 6,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -16,
        "y": -51,
        "w": 32,
        "h": 4,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -17,
        "y": -32,
        "w": 4,
        "h": 10,
        "color": "#F7F7FF"
      }
    ],
    "footprint": [
      43,
      12
    ]
  },
  {
    "key": "print",
    "name": "Coastal print",
    "mount": "wall",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "triangle",
        "x": 0,
        "y": 0,
        "x2": -29,
        "y2": 18,
        "x3": 29,
        "y3": 18,
        "color": "#926847"
      },
      {
        "type": "triangle",
        "x": 0,
        "y": 4,
        "x2": -22,
        "y2": 17,
        "x3": 22,
        "y3": 17,
        "color": "#FFF5DE"
      },
      {
        "type": "circle",
        "x": 0,
        "y": 2,
        "r": 2,
        "color": "#384943"
      },
      {
        "type": "rect",
        "x": -47,
        "y": 15,
        "w": 94,
        "h": 63,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -47,
        "y": 14,
        "w": 92,
        "h": 61,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -43,
        "y": 18,
        "w": 84,
        "h": 53,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -35,
        "y": 24,
        "w": 68,
        "h": 40,
        "color": "#9CC6B6"
      },
      {
        "type": "circle",
        "x": 16,
        "y": 34,
        "r": 7,
        "color": "#FFD84D"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -35,
            "y": 53
          },
          {
            "x": -17,
            "y": 38
          },
          {
            "x": 3,
            "y": 54
          },
          {
            "x": 18,
            "y": 44
          },
          {
            "x": 33,
            "y": 53
          },
          {
            "x": 33,
            "y": 63
          },
          {
            "x": -35,
            "y": 63
          }
        ],
        "color": "#518E88"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -35,
            "y": 58
          },
          {
            "x": -19,
            "y": 53
          },
          {
            "x": -2,
            "y": 58
          },
          {
            "x": 12,
            "y": 52
          },
          {
            "x": 33,
            "y": 61
          },
          {
            "x": 33,
            "y": 64
          },
          {
            "x": -35,
            "y": 64
          }
        ],
        "color": "#416D58"
      }
    ]
  },
  {
    "key": "chest",
    "name": "Canvas keepsake chest",
    "mount": "floor",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "rect",
        "x": -43,
        "y": -46,
        "w": 86,
        "h": 42,
        "color": "#384943"
      },
      {
        "type": "rect",
        "x": -40,
        "y": -43,
        "w": 80,
        "h": 34,
        "color": "#518E88"
      },
      {
        "type": "rect",
        "x": -39,
        "y": -19,
        "w": 78,
        "h": 10,
        "color": "#467E78"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -45,
            "y": -48
          },
          {
            "x": -38,
            "y": -62
          },
          {
            "x": 32,
            "y": -62
          },
          {
            "x": 44,
            "y": -52
          },
          {
            "x": 44,
            "y": -42
          },
          {
            "x": -45,
            "y": -42
          }
        ],
        "color": "#384943"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -42,
            "y": -49
          },
          {
            "x": -36,
            "y": -59
          },
          {
            "x": 30,
            "y": -59
          },
          {
            "x": 40,
            "y": -51
          },
          {
            "x": 40,
            "y": -46
          },
          {
            "x": -42,
            "y": -46
          }
        ],
        "color": "#9CC6B6"
      },
      {
        "type": "rect",
        "x": -43,
        "y": -45,
        "w": 86,
        "h": 6,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -35,
        "y": -57,
        "w": 7,
        "h": 47,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": 27,
        "y": -56,
        "w": 7,
        "h": 46,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -7,
        "y": -47,
        "w": 14,
        "h": 15,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -5,
        "y": -45,
        "w": 10,
        "h": 10,
        "color": "#FFD84D"
      },
      {
        "type": "rect",
        "x": -2,
        "y": -42,
        "w": 4,
        "h": 5,
        "color": "#384943"
      },
      {
        "type": "rect",
        "x": -39,
        "y": -7,
        "w": 10,
        "h": 7,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": 29,
        "y": -7,
        "w": 10,
        "h": 7,
        "color": "#926847"
      }
    ],
    "footprint": [
      80,
      16
    ]
  },
  {
    "key": "plant",
    "name": "Rubber plant",
    "mount": "floor",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "rect",
        "x": -2,
        "y": -78,
        "w": 4,
        "h": 60,
        "color": "#416D58"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 0,
            "y": -51
          },
          {
            "x": -14,
            "y": -60
          },
          {
            "x": -26,
            "y": -60
          },
          {
            "x": -17,
            "y": -52
          },
          {
            "x": -2,
            "y": -47
          }
        ],
        "color": "#416D58"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -1,
            "y": -64
          },
          {
            "x": -13,
            "y": -81
          },
          {
            "x": -30,
            "y": -84
          },
          {
            "x": -26,
            "y": -73
          },
          {
            "x": -12,
            "y": -65
          }
        ],
        "color": "#7FA879"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -2,
            "y": -65
          },
          {
            "x": -24,
            "y": -80
          },
          {
            "x": -17,
            "y": -69
          }
        ],
        "color": "#416D58"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 1,
            "y": -55
          },
          {
            "x": 13,
            "y": -69
          },
          {
            "x": 29,
            "y": -70
          },
          {
            "x": 25,
            "y": -58
          },
          {
            "x": 13,
            "y": -53
          }
        ],
        "color": "#416D58"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 5,
            "y": -57
          },
          {
            "x": 15,
            "y": -66
          },
          {
            "x": 26,
            "y": -67
          },
          {
            "x": 17,
            "y": -59
          }
        ],
        "color": "#7FA879"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 0,
            "y": -75
          },
          {
            "x": 6,
            "y": -90
          },
          {
            "x": 16,
            "y": -97
          },
          {
            "x": 17,
            "y": -84
          },
          {
            "x": 9,
            "y": -75
          }
        ],
        "color": "#7FA879"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -18,
            "y": -32
          },
          {
            "x": 18,
            "y": -32
          },
          {
            "x": 13,
            "y": -3
          },
          {
            "x": 8,
            "y": 0
          },
          {
            "x": -10,
            "y": 0
          },
          {
            "x": -15,
            "y": -4
          }
        ],
        "color": "#9F6356"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -16,
            "y": -30
          },
          {
            "x": 13,
            "y": -30
          },
          {
            "x": 9,
            "y": -5
          },
          {
            "x": -11,
            "y": -5
          }
        ],
        "color": "#DD7962"
      },
      {
        "type": "rect",
        "x": -20,
        "y": -36,
        "w": 40,
        "h": 9,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -19,
        "y": -36,
        "w": 37,
        "h": 6,
        "color": "#EDAA88"
      }
    ],
    "footprint": [
      29,
      12
    ]
  },
  {
    "key": "pinboard",
    "name": "Pinboard",
    "mount": "wall",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "rect",
        "x": -53,
        "y": 0,
        "w": 106,
        "h": 73,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -53,
        "y": 0,
        "w": 104,
        "h": 70,
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -48,
        "y": 5,
        "w": 94,
        "h": 60,
        "color": "#C59C70"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -40,
            "y": 14
          },
          {
            "x": -17,
            "y": 11
          },
          {
            "x": -14,
            "y": 38
          },
          {
            "x": -37,
            "y": 41
          }
        ],
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -35,
        "y": 20,
        "w": 12,
        "h": 3,
        "color": "#518E88"
      },
      {
        "type": "rect",
        "x": -32,
        "y": 26,
        "w": 11,
        "h": 2,
        "color": "#C49160"
      },
      {
        "type": "circle",
        "x": -29,
        "y": 14,
        "r": 3,
        "color": "#DD7962"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -6,
            "y": 18
          },
          {
            "x": 19,
            "y": 20
          },
          {
            "x": 17,
            "y": 47
          },
          {
            "x": -8,
            "y": 45
          }
        ],
        "color": "#F7F7FF"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -2,
            "y": 22
          },
          {
            "x": 14,
            "y": 23
          },
          {
            "x": 13,
            "y": 36
          },
          {
            "x": -3,
            "y": 35
          }
        ],
        "color": "#9CC6B6"
      },
      {
        "type": "circle",
        "x": 6,
        "y": 20,
        "r": 3,
        "color": "#FFD84D"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 23,
            "y": 35
          },
          {
            "x": 40,
            "y": 31
          },
          {
            "x": 44,
            "y": 52
          },
          {
            "x": 27,
            "y": 56
          }
        ],
        "color": "#DD7962"
      },
      {
        "type": "circle",
        "x": 33,
        "y": 35,
        "r": 3,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -33,
        "y": 48,
        "w": 19,
        "h": 5,
        "color": "#518E88"
      }
    ]
  },
  {
    "key": "box",
    "name": "Archive box",
    "mount": "floor",
    "scale": 1,
    "animation": "none",
    "shapes": [
      {
        "type": "polygon",
        "points": [
          {
            "x": -31,
            "y": -39
          },
          {
            "x": 25,
            "y": -39
          },
          {
            "x": 33,
            "y": -33
          },
          {
            "x": 33,
            "y": -6
          },
          {
            "x": 26,
            "y": 0
          },
          {
            "x": -31,
            "y": -5
          }
        ],
        "color": "#926847"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -30,
            "y": -34
          },
          {
            "x": 25,
            "y": -34
          },
          {
            "x": 25,
            "y": -3
          },
          {
            "x": -30,
            "y": -7
          }
        ],
        "color": "#DBC39A"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": 25,
            "y": -34
          },
          {
            "x": 32,
            "y": -39
          },
          {
            "x": 32,
            "y": -8
          },
          {
            "x": 25,
            "y": -3
          }
        ],
        "color": "#C49160"
      },
      {
        "type": "polygon",
        "points": [
          {
            "x": -34,
            "y": -41
          },
          {
            "x": -26,
            "y": -47
          },
          {
            "x": 29,
            "y": -47
          },
          {
            "x": 35,
            "y": -40
          },
          {
            "x": 26,
            "y": -33
          },
          {
            "x": -34,
            "y": -36
          }
        ],
        "color": "#F1D7A4"
      },
      {
        "type": "rect",
        "x": -34,
        "y": -37,
        "w": 61,
        "h": 6,
        "color": "#C49160"
      },
      {
        "type": "rect",
        "x": -16,
        "y": -27,
        "w": 28,
        "h": 13,
        "color": "#926847"
      },
      {
        "type": "rect",
        "x": -13,
        "y": -25,
        "w": 22,
        "h": 9,
        "color": "#FFF5DE"
      },
      {
        "type": "rect",
        "x": -9,
        "y": -22,
        "w": 14,
        "h": 2,
        "color": "#384943"
      },
      {
        "type": "rect",
        "x": -5,
        "y": -18,
        "w": 8,
        "h": 2,
        "color": "#C49160"
      }
    ],
    "footprint": [
      58,
      13
    ]
  }
];

export const PRESET_BY_KEY = Object.fromEntries(PRESETS.map(p => [p.key, p]));
