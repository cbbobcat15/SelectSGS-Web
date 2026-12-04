const wetBulbTemperatures = [
    50, 55, 60, 62, 64, 66, 68, 70, 72, 74, 75, 76, 77, 78, 80, 82, 84, 86
];
const correctionFactorRows = [
    { condensingTemperature: 85, factors: [0.98, 1.09, 1.24, 1.34, 1.44, 1.56, 1.72, 1.9, 2.16, 2.48, 2.7, 2.94, 3.25, 3.57, null, null, null, null] },
    { condensingTemperature: 90, factors: [0.83, 0.91, 1.02, 1.08, 1.14, 1.21, 1.29, 1.4, 1.53, 1.69, 1.79, 1.89, 2.01, 2.12, 2.54, 3.12, null, null] },
    { condensingTemperature: 95, factors: [0.71, 0.78, 0.85, 0.89, 0.94, 0.98, 1.03, 1.09, 1.17, 1.25, 1.29, 1.34, 1.39, 1.47, 1.63, 1.85, 2.12, 2.47] },
    { condensingTemperature: 96.3, factors: [0.69, 0.75, 0.82, 0.86, 0.9, 0.94, 0.98, 1.03, 1.1, 1.18, 1.22, 1.26, 1.31, 1.37, 1.51, 1.71, 1.94, 2.25] },
    { condensingTemperature: 100, factors: [0.63, 0.68, 0.73, 0.76, 0.79, 0.81, 0.84, 0.87, 0.92, 0.97, 1, 1.03, 1.07, 1.11, 1.2, 1.3, 1.46, 1.63] },
    { condensingTemperature: 105, factors: [0.56, 0.59, 0.62, 0.64, 0.67, 0.69, 0.71, 0.74, 0.78, 0.81, 0.83, 0.85, 0.87, 0.89, 0.95, 1.01, 1.1, 1.21] },
    { condensingTemperature: 110, factors: [0.5, 0.53, 0.55, 0.57, 0.58, 0.6, 0.62, 0.63, 0.66, 0.69, 0.7, 0.71, 0.73, 0.75, 0.79, 0.83, 0.87, 0.93] }
];
const iecUnits = [
    { model: "IEC-B-1012-AAB", baseHor: 3875.6, fanMotor: "2 x 3" },
    { model: "IEC-B-1012-NAB", baseHor: 4414.3, fanMotor: "2 x 5" },
    { model: "IEC-B-1012-PAB", baseHor: 4870.3, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAB", baseHor: 5201.8, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-NAC", baseHor: 4994.7, fanMotor: "2 x 5" },
    { model: "IEC-B-1012-PAC", baseHor: 5512.9, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAC", baseHor: 5906.6, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-PAD", baseHor: 5595.8, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAD", baseHor: 5989.5, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-NAJ", baseHor: 5567, fanMotor: "2 x 5" },
    { model: "IEC-B-1012-PAJ", baseHor: 5906.6, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAJ", baseHor: 6321.1, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-PAE", baseHor: 6963.6, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAE", baseHor: 6031, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-NAK", baseHor: 6466.2, fanMotor: "2 x 5" },
    { model: "IEC-B-1012-PAK", baseHor: 5782.3, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1012-QAK", baseHor: 6362.6, fanMotor: "2 x 10" },
    { model: "IEC-B-1012-SLJ", baseHor: 6818.5, fanMotor: "2 x 15" },
    { model: "IEC-B-1012-SLK", baseHor: 7543.9, fanMotor: "2 x 15" },
    { model: "IEC-B-1018-BAB", baseHor: 5947.9, fanMotor: "3 x 3" },
    { model: "IEC-B-1018-PAB", baseHor: 6776.9, fanMotor: "3 x 5" },
    { model: "IEC-B-1018-CAB", baseHor: 7460.8, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAB", baseHor: 7999.7, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-PAC", baseHor: 7502.5, fanMotor: "3 x 5" },
    { model: "IEC-B-1018-CAC", baseHor: 8248.6, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAC", baseHor: 8828.9, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-CAD", baseHor: 8600.9, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAD", baseHor: 9119, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-PAJ", baseHor: 8435.1, fanMotor: "3 x 5" },
    { model: "IEC-B-1018-CAJ", baseHor: 8953.2, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAJ", baseHor: 9616.4, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-CAE", baseHor: 10694.1, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAE", baseHor: 9243.4, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-PAK", baseHor: 9865.1, fanMotor: "3 x 5" },
    { model: "IEC-B-1018-CAK", baseHor: 8580.2, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1018-SAK", baseHor: 9575, fanMotor: "3 x 10" },
    { model: "IEC-B-1018-DLJ", baseHor: 10404, fanMotor: "3 x 15" },
    { model: "IEC-B-1018-DLK", baseHor: 11460.9, fanMotor: "3 x 15" },
    { model: "IEC-B-1212-AAB", baseHor: 4439, fanMotor: "2 x 3" },
    { model: "IEC-B-1212-NAB", baseHor: 5027.4, fanMotor: "2 x 5" },
    { model: "IEC-B-1212-PAB", baseHor: 5541.9, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1212-QAB", baseHor: 5939, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-NAC", baseHor: 5601, fanMotor: "2 x 5" },
    { model: "IEC-B-1212-PAC", baseHor: 6174, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1212-QAC", baseHor: 6629.7, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-PAD", baseHor: 6445.5, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1212-QAD", baseHor: 6923.7, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-QAJ", baseHor: 7541.1, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-PAE", baseHor: 7217.7, fanMotor: "2 x 7.5" },
    { model: "IEC-B-1212-QAE", baseHor: 7953, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-QAK", baseHor: 8526, fanMotor: "2 x 10" },
    { model: "IEC-B-1212-SLD", baseHor: 6963.6, fanMotor: "2 x 15" },
    { model: "IEC-B-1212-SLJ", baseHor: 7481.7, fanMotor: "2 x 15" },
    { model: "IEC-B-1212-TLJ", baseHor: 8144.9, fanMotor: "2 x 20" },
    { model: "IEC-B-1212-SLE", baseHor: 7894, fanMotor: "2 x 15" },
    { model: "IEC-B-1212-SLK", baseHor: 8599.5, fanMotor: "2 x 15" },
    { model: "IEC-B-1212-TLK", baseHor: 9202.2, fanMotor: "2 x 20" },
    { model: "IEC-B-1218-BAB", baseHor: 7233, fanMotor: "3 x 3" },
    { model: "IEC-B-1218-PAB", baseHor: 7732.2, fanMotor: "3 x 5" },
    { model: "IEC-B-1218-CAB", baseHor: 8540.7, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1218-SAB", baseHor: 9158.4, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-PAC", baseHor: 8555, fanMotor: "3 x 5" },
    { model: "IEC-B-1218-CAC", baseHor: 9437.4, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1218-SAC", baseHor: 10113.8, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-CAD", baseHor: 9761, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1218-SAD", baseHor: 10452, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-SAJ", baseHor: 11540, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-CAE", baseHor: 11025, fanMotor: "3 x 7.5" },
    { model: "IEC-B-1218-SAE", baseHor: 12157, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-SAK", baseHor: 13039, fanMotor: "3 x 10" },
    { model: "IEC-B-1218-DLD", baseHor: 10528.3, fanMotor: "3 x 15" },
    { model: "IEC-B-1218-DLJ", baseHor: 11295.1, fanMotor: "3 x 15" },
    { model: "IEC-B-1218-VLJ", baseHor: 12455.7, fanMotor: "3 x 20" },
    { model: "IEC-B-1218-DLE", baseHor: 11937.6, fanMotor: "3 x 15" },
    { model: "IEC-B-1218-DLK", baseHor: 13156.5, fanMotor: "3 x 15" },
    { model: "IEC-B-1218-VLK", baseHor: 14067.9, fanMotor: "3 x 20" }
];
const unitSpecifications = new Map([
    ["IEC-B-1012-AAB", { airFlowCfm: 43874, internalCoilVolume: 37.5 }],
    ["IEC-B-1012-NAB", { airFlowCfm: 51906, internalCoilVolume: 37.5 }],
    ["IEC-B-1012-PAB", { airFlowCfm: 58820, internalCoilVolume: 37.5 }],
    ["IEC-B-1012-QAB", { airFlowCfm: 63996, internalCoilVolume: 37.5 }],
    ["IEC-B-1012-NAC", { airFlowCfm: 51188, internalCoilVolume: 47 }],
    ["IEC-B-1012-PAC", { airFlowCfm: 58478, internalCoilVolume: 47 }],
    ["IEC-B-1012-QAC", { airFlowCfm: 63349, internalCoilVolume: 47 }],
    ["IEC-B-1012-PAD", { airFlowCfm: 57692, internalCoilVolume: 56 }],
    ["IEC-B-1012-QAD", { airFlowCfm: 62909, internalCoilVolume: 56 }],
    ["IEC-B-1012-NAJ", { airFlowCfm: 49508, internalCoilVolume: 62 }],
    ["IEC-B-1012-PAJ", { airFlowCfm: 56974, internalCoilVolume: 62 }],
    ["IEC-B-1012-QAJ", { airFlowCfm: 62674, internalCoilVolume: 62 }],
    ["IEC-B-1012-PAE", { airFlowCfm: 57432, internalCoilVolume: 65 }],
    ["IEC-B-1012-QAE", { airFlowCfm: 62708, internalCoilVolume: 65 }],
    ["IEC-B-1012-NAK", { airFlowCfm: 48767, internalCoilVolume: 72 }],
    ["IEC-B-1012-PAK", { airFlowCfm: 56333, internalCoilVolume: 72 }],
    ["IEC-B-1012-QAK", { airFlowCfm: 62115, internalCoilVolume: 72 }],
    ["IEC-B-1012-SLJ", { airFlowCfm: 70364, internalCoilVolume: 62 }],
    ["IEC-B-1012-SLK", { airFlowCfm: 69683, internalCoilVolume: 72 }],
    ["IEC-B-1018-BAB", { airFlowCfm: 67641, internalCoilVolume: 56 }],
    ["IEC-B-1018-PAB", { airFlowCfm: 80047, internalCoilVolume: 56 }],
    ["IEC-B-1018-CAB", { airFlowCfm: 90209, internalCoilVolume: 56 }],
    ["IEC-B-1018-SAB", { airFlowCfm: 97304, internalCoilVolume: 56 }],
    ["IEC-B-1018-PAC", { airFlowCfm: 78326, internalCoilVolume: 70 }],
    ["IEC-B-1018-CAC", { airFlowCfm: 89232, internalCoilVolume: 70 }],
    ["IEC-B-1018-SAC", { airFlowCfm: 96962, internalCoilVolume: 70 }],
    ["IEC-B-1018-CAD", { airFlowCfm: 88406, internalCoilVolume: 83.5 }],
    ["IEC-B-1018-SAD", { airFlowCfm: 96240, internalCoilVolume: 83.5 }],
    ["IEC-B-1018-PAJ", { airFlowCfm: 75544, internalCoilVolume: 93 }],
    ["IEC-B-1018-CAJ", { airFlowCfm: 87157, internalCoilVolume: 93 }],
    ["IEC-B-1018-SAJ", { airFlowCfm: 95837, internalCoilVolume: 93 }],
    ["IEC-B-1018-CAE", { airFlowCfm: 87978, internalCoilVolume: 97 }],
    ["IEC-B-1018-SAE", { airFlowCfm: 95854, internalCoilVolume: 97 }],
    ["IEC-B-1018-PAK", { airFlowCfm: 74025, internalCoilVolume: 108 }],
    ["IEC-B-1018-CAK", { airFlowCfm: 86119, internalCoilVolume: 108 }],
    ["IEC-B-1018-SAK", { airFlowCfm: 94939, internalCoilVolume: 108 }],
    ["IEC-B-1018-DLJ", { airFlowCfm: 107608, internalCoilVolume: 93 }],
    ["IEC-B-1018-DLK", { airFlowCfm: 107220, internalCoilVolume: 108 }],
    ["IEC-B-1212-AAB", { airFlowCfm: 48327, internalCoilVolume: 46 }],
    ["IEC-B-1212-NAB", { airFlowCfm: 57468, internalCoilVolume: 46 }],
    ["IEC-B-1212-PAB", { airFlowCfm: 65788, internalCoilVolume: 46 }],
    ["IEC-B-1212-QAB", { airFlowCfm: 71823, internalCoilVolume: 46 }],
    ["IEC-B-1212-NAC", { airFlowCfm: 56989, internalCoilVolume: 57 }],
    ["IEC-B-1212-PAC", { airFlowCfm: 65261, internalCoilVolume: 57 }],
    ["IEC-B-1212-QAC", { airFlowCfm: 71412, internalCoilVolume: 57 }],
    ["IEC-B-1212-PAD", { airFlowCfm: 64811, internalCoilVolume: 69 }],
    ["IEC-B-1212-QAD", { airFlowCfm: 71118, internalCoilVolume: 69 }],
    ["IEC-B-1212-QAJ", { airFlowCfm: 70550, internalCoilVolume: 76 }],
    ["IEC-B-1212-PAE", { airFlowCfm: 64434, internalCoilVolume: 80 }],
    ["IEC-B-1212-QAE", { airFlowCfm: 70716, internalCoilVolume: 80 }],
    ["IEC-B-1212-QAK", { airFlowCfm: 70231, internalCoilVolume: 89 }],
    ["IEC-B-1212-SLD", { airFlowCfm: 80473, internalCoilVolume: 69 }],
    ["IEC-B-1212-SLJ", { airFlowCfm: 79807, internalCoilVolume: 76 }],
    ["IEC-B-1212-TLJ", { airFlowCfm: 86853, internalCoilVolume: 76 }],
    ["IEC-B-1212-SLE", { airFlowCfm: 79797, internalCoilVolume: 80 }],
    ["IEC-B-1212-SLK", { airFlowCfm: 79005, internalCoilVolume: 89 }],
    ["IEC-B-1212-TLK", { airFlowCfm: 86199, internalCoilVolume: 89 }],
    ["IEC-B-1218-BAB", { airFlowCfm: 73404, internalCoilVolume: 69 }],
    ["IEC-B-1218-PAB", { airFlowCfm: 87035, internalCoilVolume: 69 }],
    ["IEC-B-1218-CAB", { airFlowCfm: 99677, internalCoilVolume: 69 }],
    ["IEC-B-1218-SAB", { airFlowCfm: 109087, internalCoilVolume: 69 }],
    ["IEC-B-1218-PAC", { airFlowCfm: 86204, internalCoilVolume: 86 }],
    ["IEC-B-1218-CAC", { airFlowCfm: 98802, internalCoilVolume: 86 }],
    ["IEC-B-1218-SAC", { airFlowCfm: 108361, internalCoilVolume: 86 }],
    ["IEC-B-1218-CAD", { airFlowCfm: 98041, internalCoilVolume: 102.5 }],
    ["IEC-B-1218-SAD", { airFlowCfm: 107735, internalCoilVolume: 102.5 }],
    ["IEC-B-1218-SAJ", { airFlowCfm: 106756, internalCoilVolume: 114 }],
    ["IEC-B-1218-CAE", { airFlowCfm: 97488, internalCoilVolume: 119 }],
    ["IEC-B-1218-SAE", { airFlowCfm: 107361, internalCoilVolume: 119 }],
    ["IEC-B-1218-SAK", { airFlowCfm: 105967, internalCoilVolume: 132.5 }],
    ["IEC-B-1218-DLD", { airFlowCfm: 123513, internalCoilVolume: 102.5 }],
    ["IEC-B-1218-DLJ", { airFlowCfm: 122425, internalCoilVolume: 114 }],
    ["IEC-B-1218-VLJ", { airFlowCfm: 133009, internalCoilVolume: 114 }],
    ["IEC-B-1218-DLE", { airFlowCfm: 122460, internalCoilVolume: 119 }],
    ["IEC-B-1218-DLK", { airFlowCfm: 121069, internalCoilVolume: 132.5 }],
    ["IEC-B-1218-VLK", { airFlowCfm: 131877, internalCoilVolume: 132.5 }]
]);
const r717Charges = new Map([
    ["IEC-B-1012-AAB", 384],
    ["IEC-B-1012-NAB", 384],
    ["IEC-B-1012-PAB", 384],
    ["IEC-B-1012-QAB", 384],
    ["IEC-B-1012-NAC", 478],
    ["IEC-B-1012-PAC", 478],
    ["IEC-B-1012-QAC", 478],
    ["IEC-B-1012-PAD", 572],
    ["IEC-B-1012-QAD", 572],
    ["IEC-B-1012-NAJ", 636],
    ["IEC-B-1012-PAJ", 636],
    ["IEC-B-1012-QAJ", 636],
    ["IEC-B-1012-PAE", 667],
    ["IEC-B-1012-QAE", 667],
    ["IEC-B-1012-NAK", 741],
    ["IEC-B-1012-PAK", 741],
    ["IEC-B-1012-QAK", 741],
    ["IEC-B-1012-SLJ", 636],
    ["IEC-B-1012-SLK", 741],
    ["IEC-B-1018-BAB", 573],
    ["IEC-B-1018-PAB", 573],
    ["IEC-B-1018-CAB", 573],
    ["IEC-B-1018-SAB", 573],
    ["IEC-B-1018-PAC", 714],
    ["IEC-B-1018-CAC", 714],
    ["IEC-B-1018-SAC", 714],
    ["IEC-B-1018-CAD", 855],
    ["IEC-B-1018-SAD", 855],
    ["IEC-B-1018-PAJ", 951],
    ["IEC-B-1018-CAJ", 951],
    ["IEC-B-1018-SAJ", 951],
    ["IEC-B-1018-CAE", 996],
    ["IEC-B-1018-SAE", 996],
    ["IEC-B-1018-PAK", 1108],
    ["IEC-B-1018-CAK", 1108],
    ["IEC-B-1018-SAK", 1108],
    ["IEC-B-1018-DLJ", 951],
    ["IEC-B-1018-DLK", 1108],
    ["IEC-B-1212-AAB", 472],
    ["IEC-B-1212-NAB", 472],
    ["IEC-B-1212-PAB", 472],
    ["IEC-B-1212-QAB", 472],
    ["IEC-B-1212-NAC", 587],
    ["IEC-B-1212-PAC", 587],
    ["IEC-B-1212-QAC", 587],
    ["IEC-B-1212-PAD", 703],
    ["IEC-B-1212-QAD", 703],
    ["IEC-B-1212-QAJ", 779],
    ["IEC-B-1212-PAE", 818],
    ["IEC-B-1212-QAE", 818],
    ["IEC-B-1212-QAK", 907],
    ["IEC-B-1212-SLD", 703],
    ["IEC-B-1212-SLJ", 779],
    ["IEC-B-1212-TLJ", 779],
    ["IEC-B-1212-SLE", 818],
    ["IEC-B-1212-SLK", 907],
    ["IEC-B-1212-TLK", 907],
    ["IEC-B-1218-BAB", 703],
    ["IEC-B-1218-PAB", 703],
    ["IEC-B-1218-CAB", 703],
    ["IEC-B-1218-SAB", 703],
    ["IEC-B-1218-PAC", 883],
    ["IEC-B-1218-CAC", 883],
    ["IEC-B-1218-SAC", 883],
    ["IEC-B-1218-CAD", 1049],
    ["IEC-B-1218-SAD", 1049],
    ["IEC-B-1218-SAJ", 1165],
    ["IEC-B-1218-CAE", 1223],
    ["IEC-B-1218-SAE", 1223],
    ["IEC-B-1218-SAK", 1357],
    ["IEC-B-1218-DLD", 1049],
    ["IEC-B-1218-DLJ", 1165],
    ["IEC-B-1218-VLJ", 1165],
    ["IEC-B-1218-DLE", 1223],
    ["IEC-B-1218-DLK", 1357],
    ["IEC-B-1218-VLK", 1357]
]);

function interpolateFromPoints(points, value) {
    let lowerIndex = 0;
    const upperIndex = points.findIndex(point => point.x >= value);

    if (upperIndex === -1) {
        lowerIndex = points.length - 2;
    } else if (upperIndex > 0) {
        lowerIndex = upperIndex - 1;
    }

    const lower = points[lowerIndex];
    const upper = points[lowerIndex + 1];
    const proportion = (value - lower.x) / (upper.x - lower.x);
    return lower.y + proportion * (upper.y - lower.y);
}

function getCorrectionFactor(condensingTemperature, wetBulbTemperature) {
    const factorsByCondensingTemperature = correctionFactorRows.map(row => {
        const points = row.factors
            .map((factor, index) => ({ x: wetBulbTemperatures[index], y: factor }))
            .filter(point => point.y !== null);
        return {
            x: row.condensingTemperature,
            y: interpolateFromPoints(points, wetBulbTemperature)
        };
    });

    return interpolateFromPoints(factorsByCondensingTemperature, condensingTemperature);
}

let matchingUnits = [];
let sortKey = "listPrice";
let sortDirection = "asc";
let currentResultDetails;
let selectedUnitModel = null;
let selectedCellCount = null;
let activeProductLine = "IEC";
const quoteUnitNumber = Number(new URLSearchParams(window.location.search).get("unit"));
const productLineSelect = document.getElementById("product-line");
const refrigerantSelect = document.getElementById("Refrigerant");
const r22Option = document.getElementById("r22-option");
const condenserInputs = document.getElementById("condenser-inputs");
const btrInputs = document.getElementById("btr-inputs");
const btrDesignInputs = [...btrInputs.querySelectorAll("[data-btr-design-input]")];
const btrSelectionFields = document.getElementById("btr-selection-fields");
const btrDerivedValues = document.getElementById("btr-derived-values");
const btrResultsPanel = document.getElementById("btr-results-panel");
const btrResultsRows = document.getElementById("btr-results-rows");
const btrResultsStatus = document.getElementById("btr-results-status");
const btrCapacityUnderInput = document.getElementById("btr-capacity-under");
const btrCapacityOverInput = document.getElementById("btr-capacity-over");
const stcSelectionFields = document.getElementById("stc-selection-fields");
const stcCoilMaterialSelect = document.getElementById("stc-coil-material");
const stcDefrostTypeSelect = document.getElementById("stc-defrost-type");
const stcRefrigerantSelect = document.getElementById("stc-refrigerant");
const stcRefrigerantFeedSelect = document.getElementById("stc-refrigerant-feed");
const stcFactorWarning = document.getElementById("stc-factor-warning");
const stcResultsPanel = document.getElementById("stc-results-panel");
const stcResultsRows = document.getElementById("stc-results-rows");
const stcResultsStatus = document.getElementById("stc-results-status");
const stcCapacityUnderInput = document.getElementById("stc-capacity-under");
const stcCapacityOverInput = document.getElementById("stc-capacity-over");
const stcFpiFilterSelect = document.getElementById("stc-fpi-filter");
const cfSelectionFields = document.getElementById("cf-selection-fields");
const cfRefrigerantSelect = document.getElementById("cf-refrigerant");
const cfTubeFilterSelect = document.getElementById("cf-tube-filter");
const cfCoilMaterialSelect = document.getElementById("cf-coil-material");
const cfDefrostTypeSelect = document.getElementById("cf-defrost-type");
const cfRefrigerantFeedSelect = document.getElementById("cf-refrigerant-feed");
const cfEspSelect = document.getElementById("cf-esp");
const cfResultsPanel = document.getElementById("cf-results-panel");
const cfResultsRows = document.getElementById("cf-results-rows");
const cfResultsStatus = document.getElementById("cf-results-status");
const cfCapacityUnderInput = document.getElementById("cf-capacity-under");
const cfCapacityOverInput = document.getElementById("cf-capacity-over");
const cfFpiFilterSelect = document.getElementById("cf-fpi-filter");
const flSelectionFields = document.getElementById("fl-selection-fields");
const flRefrigerantSelect = document.getElementById("fl-refrigerant");
const flTubeFilterSelect = document.getElementById("fl-tube-filter");
const flCoilMaterialSelect = document.getElementById("fl-coil-material");
const flDefrostTypeSelect = document.getElementById("fl-defrost-type");
const flRefrigerantFeedSelect = document.getElementById("fl-refrigerant-feed");
const flEspSelect = document.getElementById("fl-esp");
const flResultsPanel = document.getElementById("fl-results-panel");
const flResultsRows = document.getElementById("fl-results-rows");
const flResultsStatus = document.getElementById("fl-results-status");
const flCapacityUnderInput = document.getElementById("fl-capacity-under");
const flCapacityOverInput = document.getElementById("fl-capacity-over");
const flFpiFilterSelect = document.getElementById("fl-fpi-filter");
const dtSelectionFields = document.getElementById("dt-selection-fields");
const dtRefrigerantSelect = document.getElementById("dt-refrigerant");
const dtCoilMaterialSelect = document.getElementById("dt-coil-material");
const dtDefrostTypeSelect = document.getElementById("dt-defrost-type");
const dtRefrigerantFeedSelect = document.getElementById("dt-refrigerant-feed");
const dtReheatCoilSelect = document.getElementById("dt-reheat-coil");
const dtResultsPanel = document.getElementById("dt-results-panel");
const pcdSelectionFields = document.getElementById("pcd-selection-fields");
const pcdResultsPanel = document.getElementById("pcd-results-panel");
const pcdResultsStatus = document.getElementById("pcd-results-status");
const dtResultsRows = document.getElementById("dt-results-rows");
const dtResultsStatus = document.getElementById("dt-results-status");
const dtCapacityUnderInput = document.getElementById("dt-capacity-under");
const dtCapacityOverInput = document.getElementById("dt-capacity-over");
const dtFpiFilterSelect = document.getElementById("dt-fpi-filter");
const dtRowsFilterSelect = document.getElementById("dt-rows-filter");
const dtSeriesFilterSelect = document.getElementById("dt-series-filter");
const dtTubeFilterSelect = document.getElementById("dt-tube-filter");
const unitSelectionActions = document.getElementById("unit-selection-actions");
const findUnitButton = document.getElementById("find-unit");
findUnitButton.addEventListener("click", findUnit);
const addToQuoteButton = document.getElementById("add-to-quote");
const roomLoadInput = document.getElementById("room-load");
const numberOfEvaporatorsInput = document.getElementById("number-of-evaporators");
const handInputs = document.getElementById("hand-inputs");
const rhCountInput = document.getElementById("rh-count");
const lhCountInput = document.getElementById("lh-count");

// DT/DTX, CF and FL evaporators are ordered as right hand (-RH) and left hand (-LH) units;
// the RH and LH counts always add up to the # of Evaps.
function syncHandCounts(changed) {
    const total = Math.max(1, Math.floor(Number(numberOfEvaporatorsInput.value)) || 1);
    const clamp = value => Math.min(total, Math.max(0, Math.floor(Number(value)) || 0));
    if (changed === "rh") {
        rhCountInput.value = String(clamp(rhCountInput.value));
        lhCountInput.value = String(total - Number(rhCountInput.value));
    } else {
        lhCountInput.value = String(clamp(lhCountInput.value));
        rhCountInput.value = String(total - Number(lhCountInput.value));
    }
}
numberOfEvaporatorsInput.addEventListener("input", () => syncHandCounts("lh"));
rhCountInput.addEventListener("input", () => syncHandCounts("rh"));
lhCountInput.addEventListener("input", () => syncHandCounts("lh"));
const roomTemperatureInput = document.getElementById("room-temperature");
const targetTdInput = document.getElementById("target-td");

const iecResultColumns = [
    { key: "model", label: "Model", type: "string" },
    { key: "nominalSize", label: "Nominal Box Size", type: "string" },
    { key: "r717Tons", label: "Rated R717 Capacity", unit: "Tons", type: "number" },
    { key: "cellCount", label: "# of Cells", type: "number" },
    { key: "listPrice", label: "List Price", type: "number" },
    { key: "capacityPercent", label: "Capacity", unit: "%", type: "number" },
    { key: "baseHor", label: "Base HOR", unit: "MBH", type: "number" },
    { key: "correctedHor", label: "Corrected HOR", unit: "MBH", type: "number" },
    { key: "airFlowCfm", label: "Air Flow", unit: "CFM", type: "number" },
    { key: "fanMotor", label: "Fan Motor", unit: "HP", type: "string" },
    { key: "internalCoilVolume", label: "Internal Coil Volume", unit: "ft^3", type: "number" },
    { key: "r717ChargeLb", label: "R717 Charge", unit: "lb", type: "number" },
    { key: "shippingWeightLb", label: "Shipping Weight", unit: "lb", type: "number" },
    { key: "heaviestSectionWeightLb", label: "Heaviest Section Weight", unit: "lb", type: "number" },
    { key: "operatingWeightLb", label: "Operating Weight", unit: "lb", type: "number" }
];

function getResultColumns() {
    return iecResultColumns;
}

function areBtrDesignInputsPopulated() {
    return btrDesignInputs.every(input =>
        (input.dataset.populated === "true" ||
            input.id === "number-of-evaporators" ||
            input.id === "room-temperature") &&
        input.checkValidity()
    );
}

// Says which required fields still block the search, and marks them, so a hidden results table is never a mystery.
const requirementsHint = document.getElementById("requirements-hint");
function updateRequirementsHint(designReady) {
    const isEvaporator = ["BTR", "STC", "CF", "FL", "DT", "PCD"].includes(activeProductLine);
    const controls = [...document.querySelectorAll("#btr-inputs [required]")]
        .filter(control => !control.closest("[hidden]") && control.closest("#hand-inputs") === null);
    const missing = controls.filter(control => !control.checkValidity());
    for (const control of document.querySelectorAll("#btr-inputs .field-missing")) control.classList.remove("field-missing");
    const labelOf = control => document.querySelector(`label[for="${control.id}"]`)?.textContent.replace(/\s*\*$/, "").trim() || control.id;
    const touched = designReady || [...document.querySelectorAll("#btr-inputs [data-populated]")].length > 0;
    if (!isEvaporator || !missing.length || !touched) {
        requirementsHint.hidden = true;
        return;
    }
    for (const control of missing) control.classList.add("field-missing");
    requirementsHint.replaceChildren();
    const lead = document.createElement("strong");
    lead.textContent = designReady ? "Choose these to see matching units: " : "Enter these to continue: ";
    requirementsHint.append(lead, missing.map(labelOf).join(", "));
    requirementsHint.hidden = false;
}

function updateBtrSelectionVisibility() {
    const designInputsPopulated = areBtrDesignInputsPopulated();
    const showAdditionalFields = ["BTR", "STC", "CF", "FL", "DT", "PCD"].includes(activeProductLine) && designInputsPopulated;
    btrSelectionFields.hidden = activeProductLine !== "BTR" || !showAdditionalFields;
    stcSelectionFields.hidden = activeProductLine !== "STC" || !showAdditionalFields;
    cfSelectionFields.hidden = activeProductLine !== "CF" || !showAdditionalFields;
    flSelectionFields.hidden = activeProductLine !== "FL" || !showAdditionalFields;
    dtSelectionFields.hidden = activeProductLine !== "DT" || !showAdditionalFields;
    pcdSelectionFields.hidden = activeProductLine !== "PCD" || !showAdditionalFields;
    btrDerivedValues.hidden = !showAdditionalFields;
    const selectionsComplete = activeProductLine !== "BTR" ||
        [...btrSelectionFields.querySelectorAll("select")].every(input => input.checkValidity());
    const stcHdgDxUnsupported = activeProductLine === "STC" &&
        stcCoilMaterialSelect.value === "HDG" && stcRefrigerantFeedSelect.value === "DX";
    stcFactorWarning.textContent = stcHdgDxUnsupported
        ? "No Steel HDG correction factor is provided for R717 DX; select Recirculated or Flooded."
        : "";
    stcFactorWarning.hidden = !stcHdgDxUnsupported;
    const stcSelectionsComplete = [...stcSelectionFields.querySelectorAll("select")].every(input => input.checkValidity()) &&
        !stcHdgDxUnsupported;
    btrResultsPanel.hidden = activeProductLine !== "BTR" || !showAdditionalFields || !selectionsComplete;
    stcResultsPanel.hidden = activeProductLine !== "STC" || !showAdditionalFields || !stcSelectionsComplete;
    const cfSelectionsComplete = [...cfSelectionFields.querySelectorAll("select")].every(input => input.checkValidity());
    cfResultsPanel.hidden = activeProductLine !== "CF" || !showAdditionalFields || !cfSelectionsComplete;
    const flSelectionsComplete = [...flSelectionFields.querySelectorAll("select")].every(input => input.checkValidity());
    flResultsPanel.hidden = activeProductLine !== "FL" || !showAdditionalFields || !flSelectionsComplete;
    const dtSelectionsComplete = [...dtSelectionFields.querySelectorAll("select")].every(input => input.checkValidity());
    dtResultsPanel.hidden = activeProductLine !== "DT" || !showAdditionalFields || !dtSelectionsComplete;
    const pcdSelectionsComplete = [...pcdSelectionFields.querySelectorAll("select")].every(input => input.checkValidity());
    pcdResultsPanel.hidden = activeProductLine !== "PCD" || !showAdditionalFields || !pcdSelectionsComplete;
    updateRequirementsHint(showAdditionalFields);
    if (!showAdditionalFields) return;

    const roomTemperature = Number(roomTemperatureInput.value);
    const targetTd = Number(targetTdInput.value);
    const targetCoilTemperature = roomTemperature - targetTd;
    document.getElementById("coil-rating-condition").textContent =
        (activeProductLine === "DT" ? targetCoilTemperature >= 25 : targetCoilTemperature > 25) ? "WET" : "Frosted";
    document.getElementById("max-face-velocity").textContent =
        roomTemperature > 34 ? "630" : "N/A";
    document.getElementById("target-coil-temperature").textContent = formatBtrNumber(targetCoilTemperature);
    document.getElementById("target-room-temperature").textContent = formatBtrNumber(roomTemperature);

    // Capacities as total TR and total BTUH, for the whole room and for each coil; the per-coil rating target is also given
    // per degree of TD (the unit the ratings are tabulated in).
    const roomLoadTr = Number(roomLoadInput.value);
    const evaporatorCount = Math.max(1, Number(numberOfEvaporatorsInput.value) || 1);
    const capacityLines = tr => {
        const lines = [`${formatBtrNumber(tr)} TR`, `${formatBtrNumber(tr * 12000)} BTUH`];
        return lines;
    };
    const setDerivedLines = (id, lines, note) => {
        const output = document.getElementById(id);
        output.replaceChildren(...lines.map(text => {
            const line = document.createElement("div");
            line.textContent = text;
            return line;
        }));
        if (note) {
            const small = document.createElement("small");
            small.textContent = note;
            output.append(small);
        }
    };
    setDerivedLines("total-room-load", capacityLines(roomLoadTr));
    setDerivedLines(
        "target-capacity-per-coil",
        capacityLines(roomLoadTr / evaporatorCount),
        targetTd > 0 ? `${formatBtrNumber(roomLoadTr * 12000 / targetTd / evaporatorCount)} BTUH/TD` : "BTUH/TD: N/A"
    );
}

// The evaporator results tables share their sorting, selection and keyboard handling (results-table.js); each line supplies
// how a unit is identified and the text of its columns.
const formatTr = value => Number.isFinite(value) ? value.toFixed(2) : "N/A";
const formatCapacityDifference = value => `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
const formatCount = value => Number.isFinite(value) ? value.toLocaleString() : "N/A";
const formatListPrice = value => value ? formatCurrency(value) : "N/A";
const enableAddToQuote = () => {
    addToQuoteButton.disabled = !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100;
};

// The motor voltage is chosen once a unit is selected, so only voltages with a motor for that unit are offered.
const motorVoltageField = document.getElementById("motor-voltage-field");
const motorVoltageSelect = document.getElementById("motor-voltage");
let preferredMotorVoltage = null;
function getSelectedMotorUnit() {
    const tables = { BTR: resultsTables.btr, DT: resultsTables.dt, PCD: resultsTables.pcd };
    const table = tables[activeProductLine];
    const unit = table?.units.find(candidate => (activeProductLine === "BTR" ? candidate.model : candidate.key) === table.selectedKey);
    if (!unit) return null;
    return activeProductLine === "PCD"
        ? { line: unit.arrangement, hp: unit.fanHp, rpm: unit.fanRpm }
        : { line: activeProductLine, hp: unit.fanHp };
}
// The sticky action bar names the selected unit and its list price, and says why Add to Quote is unavailable.
const summaryModel = document.getElementById("selection-summary-model");
const summaryPrice = document.getElementById("selection-summary-price");
const summaryHint = document.getElementById("selection-summary-hint");
function syncSelectionSummary() {
    const table = resultsTables[activeProductLine.toLowerCase()];
    const unit = table?.units.find(candidate => candidate[table.idField] === table.selectedKey);
    const row = unit && document.querySelector(`#${activeProductLine.toLowerCase()}-results-rows tr[aria-selected="true"] td`);
    summaryModel.textContent = unit ? row.textContent : "None";
    summaryPrice.textContent = unit && unit.listPrice ? `${formatCurrency(unit.listPrice)} list` : "";
    const hint = unit ? "" : table ? "Select a unit in the results table to enable Add to Quote." : "";
    summaryHint.textContent = hint;
    addToQuoteButton.title = hint;
}
function syncMotorVoltage() {
    syncSelectionSummary();
    const motorUnit = getSelectedMotorUnit();
    const voltages = motorUnit ? window.selectSgsEvapMotors.availableVoltages(motorUnit.line, motorUnit.hp, motorUnit.rpm) : [];
    motorVoltageField.hidden = !voltages.length;
    const current = preferredMotorVoltage ?? motorVoltageSelect.value;
    motorVoltageSelect.replaceChildren(...voltages.map(voltage => new Option(voltage, voltage)));
    if (voltages.length) {
        motorVoltageSelect.value = voltages.includes(current) ? current : voltages.includes("460/3/60") ? "460/3/60" : voltages[0];
        preferredMotorVoltage = null;
    }
}
// Secondary facts about the selected unit, shown in the row under it; each line shows the ones its units carry.
function describeUnit(unit) {
    const number = (value, unitText, digits = 0) => Number.isFinite(value)
        ? `${value.toLocaleString(undefined, { maximumFractionDigits: digits })}${unitText ? ` ${unitText}` : ""}` : undefined;
    return [
        ["Coil capacity", number(unit.coilCapacity, "BTUH/TD")],
        ["Face area", number(unit.faceArea, "ft\u00b2", 1)],
        ["Surface area", number(unit.surfaceAreaSqFt, "ft\u00b2")],
        ["Coil volume", number(unit.coilVolumeFt3, "ft\u00b3", 1)],
        ["Coil weight", number(unit.coilWeightLb, "lb")],
        ["Fans", Number.isFinite(unit.fans) ? String(unit.fans) : undefined],
        ["Fan diameter", number(unit.fanDiameterIn, "in")],
        ["External static", Number.isFinite(unit.esp) ? `${unit.esp}" w.c.` : undefined]
    ];
}
const createResultsTable = (line, statusElement, idField, rowValues, sortValue) => window.selectSgsResultsTable.create({
    rowsBody: document.getElementById(`${line}-results-rows`),
    header: document.getElementById(`${line}-results-header`),
    statusElement, idField, rowValues, sortValue, onSelect: enableAddToQuote, onChange: syncMotorVoltage, details: describeUnit
});
const resultsTables = {
    btr: createResultsTable("btr", btrResultsStatus, "model", unit => [
        `${unit.model}${unit.reheatCoil === "HGR" ? "/2" : ""}`,
        String(unit.finsPerInch),
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatBtrNumber(unit.airFlowCfm, 0),
        formatCurrency(unit.listPrice),
        `${formatBtrNumber(unit.fanHp)} HP`
    ]),
    stc: createResultsTable("stc", stcResultsStatus, "model", unit => [
        unit.model,
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatCount(unit.airFlowCfm),
        unit.fanHp,
        formatCount(unit.motorRpm),
        formatListPrice(unit.listPrice)
    ], (unit, key) => {
        // STC fan HP is text such as "2 x 1/2"; sort by the total horsepower.
        if (key !== "fanHp") return window.selectSgsResultsTable.defaultSortValue(unit, key);
        const match = /^(\d+)\s*x\s*(?:(\d+)\/(\d+)|(\d+(?:\.\d+)?))/.exec(String(unit.fanHp ?? ""));
        if (!match) return null;
        const horsepower = match[2] ? Number(match[2]) / Number(match[3]) : Number(match[4]);
        return Number(match[1]) * horsepower;
    }),
    cf: createResultsTable("cf", cfResultsStatus, "key", unit => [
        unit.model,
        unit.finsPerInch,
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatCount(unit.airFlowCfm),
        unit.fanHpLabel,
        formatListPrice(unit.listPrice)
    ]),
    fl: createResultsTable("fl", flResultsStatus, "key", unit => [
        unit.model,
        unit.finsPerInch,
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatCount(unit.airFlowCfm),
        unit.fanHpLabel,
        formatListPrice(unit.listPrice)
    ]),
    dt: createResultsTable("dt", dtResultsStatus, "key", unit => [
        unit.displayModel,
        unit.reheatCoil === "HGR" ? `${unit.rowsDeep}+2` : unit.rowsDeep,
        unit.finsPerInch,
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatCount(unit.airFlowCfm),
        unit.fanHpLabel,
        formatListPrice(unit.listPrice)
    ], (unit, key) => key === "model" ? unit.displayModel : window.selectSgsResultsTable.defaultSortValue(unit, key)),
    pcd: createResultsTable("pcd", pcdResultsStatus, "key", unit => [
        unit.model,
        unit.reheatCoil === "HGR" || unit.reheatCoil === "HBR" ? `${unit.rowsDeep}+2` : unit.rowsDeep,
        unit.finsPerInch,
        formatTr(unit.actualTr),
        formatTr(unit.dtmTr),
        formatCapacityDifference(unit.capacityDifference),
        formatBtrNumber(unit.faceVelocity, 0),
        formatCount(unit.airFlowCfm),
        unit.fanHpLabel,
        unit.fanRpm,
        formatListPrice(unit.listPrice)
    ])
};

function clearBtrResults() {
    resultsTables.btr.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function clearCfResults() {
    resultsTables.cf.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function clearFlResults() {
    resultsTables.fl.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function clearDtResults() {
    resultsTables.dt.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function clearPcdResults() {
    resultsTables.pcd.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function clearStcResults() {
    resultsTables.stc.clear("Click Find Units to refresh the results.");
    addToQuoteButton.disabled = true;
}

function setProductLine(productLine) {
    activeProductLine = ["IEC", "DTC", "BTR", "STC", "CF", "FL", "DT", "PCD"].includes(productLine) ? productLine : "IEC";
    productLineSelect.value = activeProductLine;
    const isEvaporator = ["BTR", "STC", "CF", "FL", "DT", "PCD"].includes(activeProductLine);
    condenserInputs.hidden = isEvaporator;
    btrInputs.hidden = !isEvaporator;
    btrResultsPanel.hidden = true;
    stcResultsPanel.hidden = true;
    cfResultsPanel.hidden = true;
    flResultsPanel.hidden = true;
    dtResultsPanel.hidden = true;
    pcdResultsPanel.hidden = true;
    unitSelectionActions.hidden = false;
    findUnitButton.hidden = isEvaporator;
    // RH/LH counts are entered on the quote page's Selected Unit panel for PC/PF/PH, so they are not asked for here.
    handInputs.style.display = ["CF", "FL", "DT"].includes(activeProductLine) ? "contents" : "none";
    if (activeProductLine === "PCD") {
        lhCountInput.value = "0";
        syncHandCounts("lh");
    }
    document.getElementById("result").hidden = isEvaporator;
    updateBtrSelectionVisibility();
    r22Option.disabled = activeProductLine !== "IEC";
    if (activeProductLine !== "IEC") refrigerantSelect.value = "R717";
}

// Actual tons of refrigeration of a result row: traditional (rated BTUH/TD x target TD / 12,000) and DTM, which accounts for the
// air temperature change across the coil: TR = (BTUH / (1 - BTUH / (2 x 60 x 0.24 x 0.083 x CFM x TD))) / 12,000.
function getResultTonnage(coilCapacity, airFlowCfm) {
    const targetTd = Number(targetTdInput.value);
    const btuh = coilCapacity * targetTd;
    const air = 2 * 60 * 0.24 * 0.083 * airFlowCfm * targetTd;
    const ratio = btuh / air;
    return {
        actualTr: btuh / 12000,
        dtmTr: Number.isFinite(ratio) && ratio < 1 ? btuh / (1 - ratio) / 12000 : null
    };
}

function formatBtrNumber(value, maximumFractionDigits = 2) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(value);
}

function getBtrFanMotorHp(fanDescription) {
    const horsepower = fanDescription.split("x").pop().trim().split("/").map(Number);
    return horsepower[0] / (horsepower[1] ?? 1);
}

function formatCurrency(value) {
    return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(value);
}

function findBtrUnits() {
    resultsTables.btr.units = [];
    resultsTables.btr.selectedKey = null;
    addToQuoteButton.disabled = true;
    btrResultsRows.replaceChildren();
    const invalidDesignInput = btrDesignInputs.find(input => !input.checkValidity());
    if (invalidDesignInput) {
        invalidDesignInput.reportValidity();
        btrResultsStatus.textContent = "Enter valid values for all four BTR design inputs.";
        return;
    }
    if (!areBtrDesignInputsPopulated()) {
        btrResultsStatus.textContent = "Enter Room Load and Target TD to search for BTR units.";
        return;
    }

    const invalidSelectionInput = [...btrSelectionFields.querySelectorAll("select")].find(input => !input.checkValidity());
    if (invalidSelectionInput) {
        invalidSelectionInput.reportValidity();
        btrResultsStatus.textContent = "Choose a value for each BTR selection field.";
        return;
    }

    const invalidFilterInput = [btrCapacityUnderInput, btrCapacityOverInput].find(input =>
        !input.checkValidity() || input.value.trim() === ""
    );
    if (invalidFilterInput) {
        invalidFilterInput.reportValidity();
        btrResultsStatus.textContent = "Enter valid capacity tolerance filters.";
        return;
    }

    const roomLoad = Number(roomLoadInput.value);
    const targetTd = Number(targetTdInput.value);
    const evaporatorCount = Number(numberOfEvaporatorsInput.value);
    const targetCapacity = roomLoad * 12000 / targetTd / evaporatorCount;
    if (!Number.isFinite(targetCapacity) || targetCapacity <= 0) {
        btrResultsStatus.textContent = "Enter a Room Load and Target TD that produce a positive target capacity per coil.";
        return;
    }

    const material = document.getElementById("coil-material").value;
    const materialGroup = material === "SS/AL" || material === "AL/AL" ? "ssOrAl" : "steelOrCu";
    const capacityType = document.getElementById("refrigerant-feed").value === "DX" ? "dx" : "recirc";
    const availableUnits = window.selectSgsBtrRatings;
    if (!Array.isArray(availableUnits) || availableUnits.length === 0) {
        btrResultsStatus.textContent = "BTR rating data could not be loaded. Refresh the page and try again.";
        console.error("BTR rating data could not be loaded.");
        return;
    }
    const btrPricing = window.selectSgsBtrProductPricing?.models;
    if (!btrPricing) {
        btrResultsStatus.textContent = "BTR pricing data could not be loaded. Refresh the page and try again.";
        console.error("BTR pricing data could not be loaded.");
        return;
    }

    const minimumDifference = Number(btrCapacityUnderInput.value);
    const maximumDifference = Number(btrCapacityOverInput.value);
    const maximumFaceVelocity = Number(roomTemperatureInput.value) > 34 ? 630 : Infinity;
    const reheatCoil = document.getElementById("reheat-coil").value;
    const hasReheat = reheatCoil === "HGR";
    const hasUnsupportedReheatModels = hasReheat && availableUnits.some(unit => unit.model.endsWith("8"));
    const missingPricing = [];
    const matches = availableUnits.flatMap(unit => {
        const coilCapacity = unit.capacities[materialGroup][capacityType];
        const capacityDifference = (coilCapacity - targetCapacity) / targetCapacity * 100;
        const reheatModel = hasReheat
            ? unit.model.replace(/(\d)$/, (_, rows) => String(Number(rows) + 2))
            : unit.model;
        const physicalUnit = hasReheat
            ? availableUnits.find(candidate => candidate.model === reheatModel)
            : unit;
        if (!physicalUnit) return [];
        const listPrice = btrPricing[physicalUnit.model]?.[material]?.basePrices?.[
            document.getElementById("defrost-type").value
        ];
        if (!Number.isFinite(listPrice)) {
            missingPricing.push(`${physicalUnit.model} (${material}, ${document.getElementById("defrost-type").value})`);
            return [];
        }
        const faceVelocity = physicalUnit.cfm / physicalUnit.coilFaceArea;
        if (capacityDifference < minimumDifference || capacityDifference > maximumDifference ||
            faceVelocity > maximumFaceVelocity) {
            return [];
        }

        return [{
            model: unit.model,
            ...(hasReheat ? { reheatCoil, reheatModel } : {}),
            coilCapacity,
            ...getResultTonnage(coilCapacity, physicalUnit.cfm),
            capacityDifference,
            faceVelocity,
            airFlowCfm: physicalUnit.cfm,
            finsPerInch: 4,
            listPrice,
            fanHp: getBtrFanMotorHp(unit.fans)
        }];
    });

    resultsTables.btr.units = matches;
    resultsTables.btr.render();
    if (missingPricing.length) {
        btrResultsStatus.textContent = `Pricing is unavailable for ${missingPricing.join(", ")}. Refresh the pricing data and try again.`;
        console.error("BTR list pricing is unavailable.", missingPricing);
    } else {
        btrResultsStatus.textContent = matches.length
            ? `${matches.length} matching coil${matches.length === 1 ? "" : "s"} found.${hasUnsupportedReheatModels ? " HGR is unavailable for 8-row coils because 10-row pricing and specifications are not available." : ""}`
            : `No coils match the selected capacity range.${hasUnsupportedReheatModels ? " HGR is unavailable for 8-row coils because 10-row pricing and specifications are not available." : ""}`;
    }
}

function findStcUnits() {
    resultsTables.stc.units = [];
    resultsTables.stc.selectedKey = null;
    addToQuoteButton.disabled = true;
    stcResultsRows.replaceChildren();
    const invalidDesignInput = btrDesignInputs.find(input => !input.checkValidity());
    if (invalidDesignInput) {
        invalidDesignInput.reportValidity();
        stcResultsStatus.textContent = "Enter valid values for all four STC design inputs.";
        return;
    }
    if (!areBtrDesignInputsPopulated()) {
        stcResultsStatus.textContent = "Enter Room Load and Target TD to search for STC units.";
        return;
    }

    const invalidSelectionInput = [stcRefrigerantSelect, stcCoilMaterialSelect, stcDefrostTypeSelect, stcRefrigerantFeedSelect].find(input =>
        !input.checkValidity()
    );
    if (invalidSelectionInput) {
        invalidSelectionInput.reportValidity();
        stcResultsStatus.textContent = "Choose an STC refrigerant, coil material, defrost type and refrigerant feed.";
        return;
    }
    if (stcCoilMaterialSelect.value === "HDG" && stcRefrigerantFeedSelect.value === "DX") {
        stcResultsStatus.textContent =
            "No Steel HDG correction factor is provided for R717 DX; select Recirculated or Flooded.";
        return;
    }

    const invalidFilterInput = [stcCapacityUnderInput, stcCapacityOverInput].find(input =>
        !input.checkValidity() || input.value.trim() === ""
    );
    if (invalidFilterInput) {
        invalidFilterInput.reportValidity();
        stcResultsStatus.textContent = "Enter valid capacity tolerance filters.";
        return;
    }

    const roomLoad = Number(roomLoadInput.value);
    const targetTd = Number(targetTdInput.value);
    const evaporatorCount = Number(numberOfEvaporatorsInput.value);
    const targetCapacity = roomLoad * 12000 / targetTd / evaporatorCount;
    if (!Number.isFinite(targetCapacity) || targetCapacity <= 0) {
        stcResultsStatus.textContent = "Enter a Room Load and Target TD that produce a positive target capacity per coil.";
        return;
    }

    const targetCoilTemperature = Number(roomTemperatureInput.value) - targetTd;
    const coilRatingCondition = targetCoilTemperature > 25 ? "WET" : "Frosted";
    const capacityKey = coilRatingCondition === "WET" ? "wetCapacityBtuhPerTd" : "frostedCapacityBtuhPerTd";
    const coilMaterial = stcCoilMaterialSelect.value;
    const refrigerantFeed = stcRefrigerantFeedSelect.value;
    const defrostType = stcDefrostTypeSelect.value;
    const minimumDifference = Number(stcCapacityUnderInput.value);
    const maximumDifference = Number(stcCapacityOverInput.value);
    const fpiFilter = window.selectSgsMultiFilter.list(stcFpiFilterSelect.value)?.map(Number) ?? null;
    const maximumFaceVelocity = Number(roomTemperatureInput.value) > 34 ? 630 : Infinity;
    const availableUnits = window.selectSgsStcRatings;
    if (!Array.isArray(availableUnits) || availableUnits.length === 0) {
        stcResultsStatus.textContent = "STC rating data could not be loaded. Refresh the page and try again.";
        console.error("STC rating data could not be loaded.");
        return;
    }
    const capacityCorrections = window.selectSgsStcCapacityCorrections;
    if (!capacityCorrections || !Array.isArray(capacityCorrections.applicableFinsPerInch)) {
        stcResultsStatus.textContent = "STC capacity correction data could not be loaded. Refresh the page and try again.";
        console.error("STC capacity correction data could not be loaded.");
        return;
    }

    const missingCorrectionModels = new Set();
    resultsTables.stc.units = availableUnits.flatMap(unit => {
        if (fpiFilter !== null && !fpiFilter.includes(unit.finsPerInch)) return [];
        const catalogCoilCapacity = unit[capacityKey];
        if (!Number.isFinite(catalogCoilCapacity)) return [];
        const rowCount = Number(unit.rowsDeep);
        const finsPerInch = Number(unit.finsPerInch);
        if (!capacityCorrections.applicableFinsPerInch.includes(finsPerInch)) {
            missingCorrectionModels.add(`${unit.model} (${finsPerInch} FPI)`);
            return [];
        }
        const appliedCapacityCorrections = [];
        const addCorrection = (label, factorsByRows) => {
            const factor = factorsByRows?.[rowCount];
            if (!Number.isFinite(factor)) return false;
            appliedCapacityCorrections.push({ label, factor });
            return true;
        };
        if (coilRatingCondition === "WET" &&
            !addCorrection("Wet coil to 32°F SST", capacityCorrections.wetCoilTo32FSst)) {
            missingCorrectionModels.add(`${unit.model} (${rowCount} rows, Wet)`);
            return [];
        }
        if (refrigerantFeed === "DX" &&
            !addCorrection("R717 Ammonia (NHS) DX", capacityCorrections.r717AmmoniaDxTo0FSst)) {
            missingCorrectionModels.add(`${unit.model} (${rowCount} rows, R717 DX)`);
            return [];
        }
        if (coilMaterial === "HDG" &&
            !addCorrection("Steel HDG Recirculated / Flooded", capacityCorrections.steelHdgRecirculatedFlooded)) {
            missingCorrectionModels.add(`${unit.model} (${rowCount} rows, Steel HDG)`);
            return [];
        }
        const capacityCorrectionFactor = appliedCapacityCorrections.reduce(
            (combinedFactor, correction) => combinedFactor * correction.factor,
            1
        );
        const coilCapacity = catalogCoilCapacity * capacityCorrectionFactor;
        const capacityDifference = (coilCapacity - targetCapacity) / targetCapacity * 100;
        if (capacityDifference < minimumDifference || capacityDifference > maximumDifference ||
            unit.faceVelocityFpm > maximumFaceVelocity) {
            return [];
        }
        const modelMatch = /^STC(\d+)-(\d{2})-([A-C])[A-Z]$/.exec(unit.model);
        const pricingModel = modelMatch
            ? `STC${modelMatch[1]}${coilMaterial === "AL" ? "A" : coilMaterial === "SS" ? "B" : coilMaterial === "CU" ? "C" : "S"}-${modelMatch[2]}-${unit.fanDiameterIn === 24 ? "A" : modelMatch[3]}`
            : null;
        let listPrice = null;
        if (pricingModel) {
            const pricingKey = defrostType === "HTS" ? "HTS" : "A/HGC";
            const basePrice = window.selectSgsStcProductPricing?.models?.[pricingModel]?.basePrices?.[pricingKey];
            listPrice = Number.isFinite(basePrice) ? basePrice : null;
        }
        return [{
            ...unit,
            coilMaterial,
            refrigerant: stcRefrigerantSelect.value,
            refrigerantFeed,
            defrostType,
            pricingModel,
            listPrice,
            coilCapacity,
            ...getResultTonnage(coilCapacity, unit.airFlowCfm),
            catalogCoilCapacity,
            capacityCorrectionFactor,
            appliedCapacityCorrections,
            capacityDifference,
            coilRatingCondition,
            faceVelocity: unit.faceVelocityFpm
        }];
    });

    if (missingCorrectionModels.size) {
        resultsTables.stc.units = [];
        stcResultsStatus.textContent =
            `STC correction factors are missing for ${[...missingCorrectionModels].join(", ")}. Refresh the rating data.`;
        console.error("STC correction factors are missing.", [...missingCorrectionModels]);
        return;
    }

    resultsTables.stc.render();
    stcResultsStatus.textContent = resultsTables.stc.units.length
        ? ""
        : `No STC coils match the selected capacity range and ${coilRatingCondition} rating condition.`;
}

// CF and FL evaporators are rated and priced the same way, so one search function serves both; `line` supplies the page
// controls, the data tables and the few differences between them (defrost price keys, which selections need 3/4" tubes).
const coilMaterialCodes = { AL: "A", SS: "B", CU: "C", HDG: "S" };
const cfFamilyLines = {
    CF: {
        code: "CF",
        table: resultsTables.cf, rowsBody: cfResultsRows, status: cfResultsStatus,
        refrigerantSelect: cfRefrigerantSelect, refrigerantFeedSelect: cfRefrigerantFeedSelect, fpiFilterSelect: cfFpiFilterSelect,
        espSelect: cfEspSelect, defrostTypeSelect: cfDefrostTypeSelect, coilMaterialSelect: cfCoilMaterialSelect,
        capacityUnderInput: cfCapacityUnderInput, capacityOverInput: cfCapacityOverInput, tubeFilterSelect: cfTubeFilterSelect,
        ratings: () => window.selectSgsCfRatings, corrections: () => window.selectSgsCfCapacityCorrections,
        pricing: () => window.selectSgsCfProductPricing, dimensions: () => window.selectSgsCfDimensions,
        coilMaterialCodes: coilMaterialCodes,
        defrostPriceKeys: { A: "A_HGC", HGC: "A_HGC", HGS: "HGS_HGP", HGP: "HGS_HGP", ED: "ED", EDL: "EDL" },
        requiresThreeQuarterTube: () => cfRefrigerantFeedSelect.value === "DX" ||
            ["HGC", "ED", "EDL"].includes(cfDefrostTypeSelect.value) || cfCoilMaterialSelect.value === "CU"
    },
    FL: {
        code: "FL",
        table: resultsTables.fl, rowsBody: flResultsRows, status: flResultsStatus,
        refrigerantSelect: flRefrigerantSelect, refrigerantFeedSelect: flRefrigerantFeedSelect, fpiFilterSelect: flFpiFilterSelect,
        espSelect: flEspSelect, defrostTypeSelect: flDefrostTypeSelect, coilMaterialSelect: flCoilMaterialSelect,
        capacityUnderInput: flCapacityUnderInput, capacityOverInput: flCapacityOverInput, tubeFilterSelect: flTubeFilterSelect,
        ratings: () => window.selectSgsFlRatings, corrections: () => window.selectSgsFlCapacityCorrections,
        pricing: () => window.selectSgsFlProductPricing, dimensions: () => window.selectSgsFlDimensions,
        coilMaterialCodes: coilMaterialCodes,
        defrostPriceKeys: { WD: "WD", A: "A_HGC", HGC: "A_HGC", HGS: "HGS_HGP", HGP: "HGS_HGP", ED: "ED", EDL: "EDL" },
        requiresThreeQuarterTube: () => flRefrigerantFeedSelect.value === "DX" ||
            ["HGC", "ED", "EDL"].includes(flDefrostTypeSelect.value) || flCoilMaterialSelect.value === "CU"
    }
};

function interpolateCfFamilyFactor(pointsByVelocity, rowsDeep, faceVelocity) {
    const velocities = Object.keys(pointsByVelocity).map(Number).sort((first, second) => first - second);
    const factorAt = velocity => pointsByVelocity[velocity]?.[rowsDeep];
    if (faceVelocity <= velocities[0]) return factorAt(velocities[0]);
    if (faceVelocity >= velocities[velocities.length - 1]) return factorAt(velocities[velocities.length - 1]);
    const upperIndex = velocities.findIndex(velocity => velocity >= faceVelocity);
    const lower = velocities[upperIndex - 1];
    const upper = velocities[upperIndex];
    const lowerFactor = factorAt(lower);
    const upperFactor = factorAt(upper);
    if (!Number.isFinite(lowerFactor) || !Number.isFinite(upperFactor)) return undefined;
    return lowerFactor + (upperFactor - lowerFactor) * (faceVelocity - lower) / (upper - lower);
}

// Base price is at the row's standard motor HP; other motor sizes add the "CF FL Std Mtr Adds" difference per motor.
function getCfFamilyBasePrice(line, pricing, defrostType, fans, fanHp) {
    const basePrice = pricing?.basePrices?.[line.defrostPriceKeys[defrostType]];
    if (!Number.isFinite(basePrice)) return null;
    const motorAdders = line.pricing()?.motorAdders?.[String(pricing.standardHp)];
    const motorAdder = motorAdders?.[String(fanHp)];
    if (!Number.isFinite(motorAdder)) return null;
    return basePrice + motorAdder * fans;
}

function findCfFamilyUnits(line) {
    line.table.units = [];
    line.table.selectedKey = null;
    addToQuoteButton.disabled = true;
    line.rowsBody.replaceChildren();
    const invalidDesignInput = btrDesignInputs.find(input => !input.checkValidity());
    if (invalidDesignInput) {
        invalidDesignInput.reportValidity();
        line.status.textContent = `Enter valid values for all four ${line.code} design inputs.`;
        return;
    }
    if (!areBtrDesignInputsPopulated()) {
        line.status.textContent = `Enter Room Load and Target TD to search for ${line.code} units.`;
        return;
    }
    const selections = [line.refrigerantSelect, line.coilMaterialSelect, line.defrostTypeSelect,
        line.refrigerantFeedSelect, line.espSelect];
    const invalidSelectionInput = selections.find(input => !input.checkValidity());
    if (invalidSelectionInput) {
        invalidSelectionInput.reportValidity();
        line.status.textContent = `Choose a ${line.code} refrigerant, coil material, defrost type, refrigerant feed and ESP.`;
        return;
    }
    const invalidFilterInput = [line.capacityUnderInput, line.capacityOverInput].find(input =>
        !input.checkValidity() || input.value.trim() === ""
    );
    if (invalidFilterInput) {
        invalidFilterInput.reportValidity();
        line.status.textContent = "Enter valid capacity tolerance filters.";
        return;
    }

    const roomLoad = Number(roomLoadInput.value);
    const targetTd = Number(targetTdInput.value);
    const evaporatorCount = Number(numberOfEvaporatorsInput.value);
    const targetCapacity = roomLoad * 12000 / targetTd / evaporatorCount;
    if (!Number.isFinite(targetCapacity) || targetCapacity <= 0) {
        line.status.textContent = "Enter a Room Load and Target TD that produce a positive target capacity per coil.";
        return;
    }
    const availableUnits = line.ratings();
    const corrections = line.corrections();
    const pricingData = line.pricing();
    if (!Array.isArray(availableUnits) || availableUnits.length === 0 || !corrections || !pricingData) {
        line.status.textContent = `${line.code} rating data could not be loaded. Refresh the page and try again.`;
        console.error(`${line.code} rating, correction or pricing data could not be loaded.`);
        return;
    }

    // Coil temperature above 30°F is a wet coil; at or below 30°F it is a frosted coil (Table 2).
    const targetCoilTemperature = Number(roomTemperatureInput.value) - targetTd;
    const coilRatingCondition = targetCoilTemperature > 30 ? "WET" : "Frosted";
    const tubeFilter = window.selectSgsMultiFilter.list(line.tubeFilterSelect.value);
    // DX feed, HGC, ED and EDL are available on 3/4" (D) tube coils only; copper is priced for 3/4" tube only.
    const threeQuarterInchOnly = line.requiresThreeQuarterTube();
    const coilMaterial = line.coilMaterialSelect.value;
    const refrigerantFeed = line.refrigerantFeedSelect.value;
    const defrostType = line.defrostTypeSelect.value;
    const esp = Number(line.espSelect.value);
    const minimumDifference = Number(line.capacityUnderInput.value);
    const maximumDifference = Number(line.capacityOverInput.value);
    const fpiFilter = window.selectSgsMultiFilter.list(line.fpiFilterSelect.value)?.map(Number) ?? null;
    const maximumFaceVelocity = Number(roomTemperatureInput.value) > 34 ? 630 : Infinity;
    const missingCorrectionModels = new Set();

    line.table.units = availableUnits.flatMap(unit => {
        if (unit.esp !== esp || (tubeFilter && !tubeFilter.includes(unit.tube))) return [];
        if (unit.tube === "E" && threeQuarterInchOnly) return [];
        if (fpiFilter !== null && !fpiFilter.includes(unit.finsPerInch)) return [];
        if (!Number.isFinite(unit.capacityBtuhPerTd) || !Number.isFinite(unit.faceVelocityFpm)) return [];
        if (unit.faceVelocityFpm > maximumFaceVelocity) return [];
        const rowCount = String(unit.rowsDeep);
        const appliedCapacityCorrections = [];
        const addCorrection = (label, factor) => {
            if (!Number.isFinite(factor)) return false;
            appliedCapacityCorrections.push({ label, factor });
            return true;
        };
        // Table 2: face velocity (frosted) or face velocity and FPI (wet; 3 FPI uses the 4 FPI column).
        const velocityFactor = coilRatingCondition === "WET"
            ? interpolateCfFamilyFactor(corrections.wetByFinsAndFaceVelocity["4"], rowCount, unit.faceVelocityFpm)
            : interpolateCfFamilyFactor(corrections.frostedByFaceVelocity, rowCount, unit.faceVelocityFpm);
        if (!addCorrection(`Table 2 ${coilRatingCondition === "WET" ? "wet" : "frosted"} coil`, velocityFactor)) {
            missingCorrectionModels.add(`${unit.model} (${rowCount} rows, ${coilRatingCondition})`);
            return [];
        }
        // Table 1: ammonia TEV (DX) to 0°F SST applies at any SST.
        if (refrigerantFeed === "DX" && !addCorrection("R717 Ammonia DX", corrections.ammoniaDx[rowCount])) {
            missingCorrectionModels.add(`${unit.model} (${rowCount} rows, R717 DX)`);
            return [];
        }
        const capacityCorrectionFactor = appliedCapacityCorrections.reduce(
            (combinedFactor, correction) => combinedFactor * correction.factor, 1);
        const coilCapacity = unit.capacityBtuhPerTd * capacityCorrectionFactor;
        const capacityDifference = (coilCapacity - targetCapacity) / targetCapacity * 100;
        if (capacityDifference < minimumDifference || capacityDifference > maximumDifference) return [];

        const prefix = `${line.code}${unit.tube}${line.coilMaterialCodes[coilMaterial]}${unit.fans}${unit.fanSize}`;
        const pricingModel = `${prefix}-${unit.faceArea.padStart(2, "0")}${unit.rowsDeep}${unit.finsPerInch}`;
        const pricing = pricingData.models[pricingModel];
        const listPrice = getCfFamilyBasePrice(line, pricing, defrostType, unit.fans, unit.fanHp);
        // Units that cannot be priced for the selected material and defrost type are not offered.
        if (!Number.isFinite(listPrice)) return [];
        const dimensions = line.dimensions()?.[`${unit.fans}${unit.fanSize}-${unit.faceArea}`] ?? null;
        return [{
            ...unit,
            key: `${unit.model}|${unit.finsPerInch}|${unit.fanHp}`,
            coilMaterial,
            refrigerant: line.refrigerantSelect.value,
            refrigerantFeed,
            defrostType,
            pricingModel,
            listPrice,
            coilCapacity,
            ...getResultTonnage(coilCapacity, unit.airFlowCfm),
            capacityCorrectionFactor,
            appliedCapacityCorrections,
            capacityDifference,
            coilRatingCondition,
            faceVelocity: unit.faceVelocityFpm,
            fanHpTotal: unit.fans * unit.fanHp,
            fanHpLabel: `${unit.fans} x ${unit.fanHp}`,
            dimensionsIn: dimensions
        }];
    });

    if (missingCorrectionModels.size) {
        line.table.units = [];
        line.status.textContent =
            `${line.code} correction factors are missing for ${[...missingCorrectionModels].slice(0, 5).join(", ")}. Refresh the rating data.`;
        console.error(`${line.code} correction factors are missing.`, [...missingCorrectionModels]);
        return;
    }

    line.table.render();
    line.status.textContent = line.table.units.length
        ? ""
        : `No ${line.code} coils match the selected capacity range and ${coilRatingCondition} rating condition.`;
}

function findCfUnits() {
    findCfFamilyUnits(cfFamilyLines.CF);
}

function findFlUnits() {
    findCfFamilyUnits(cfFamilyLines.FL);
}

const dtRefrigerantCodes = { R717: "A", R22: "V", R404A: "S", R507: "P" };
const dtDefrostPriceKeys = { A: "A_HGC", HGC: "A_HGC", HGS: "HGS_HGP", HGP: "HGS_HGP", HTS: "HTS_HTP", HTP: "HTS_HTP", WD: "WD", ED: "ED", EDL: "EDL" };

// Copper tube coils cannot be used with ammonia, so R717 offers SS, AL and Steel HDG and the halocarbons offer CU only.
// Steel coils have no electric defrost prices.
function syncDtSelectionOptions() {
    const refrigerant = dtRefrigerantSelect.value;
    for (const option of dtCoilMaterialSelect.options) {
        if (!option.dataset.dtRefrigerants) continue;
        const allowed = option.dataset.dtRefrigerants.split(" ").includes(refrigerant);
        option.hidden = !allowed;
        option.disabled = !allowed;
    }
    if (dtCoilMaterialSelect.selectedOptions[0]?.disabled) dtCoilMaterialSelect.value = "";
    const steel = dtCoilMaterialSelect.value === "HDG";
    for (const option of dtDefrostTypeSelect.options) {
        if (option.value === "ED" || option.value === "EDL") option.disabled = steel;
    }
    if (dtDefrostTypeSelect.selectedOptions[0]?.disabled && dtDefrostTypeSelect.value) dtDefrostTypeSelect.value = "";
    // Hot gas reheat is priced for AL, SS and CU coils (same as the BTR); there is no steel reheat coil.
    dtReheatCoilSelect.querySelector('option[value="HGR"]').disabled = steel;
    if (steel) dtReheatCoilSelect.value = "";
}

syncDtSelectionOptions();

// Section 1.6: factor for DX-frosted ratings at low suction temperature, linear between the table points.
function getDtLowSuctionFactor(coilTemperature) {
    const points = window.selectSgsDtCapacityCorrections.lowSuctionTemperaturePoints;
    if (coilTemperature >= points[0][0]) return 1;
    for (let index = 1; index < points.length; index++) {
        const [lowerTemperature, lowerFactor] = points[index];
        const [upperTemperature, upperFactor] = points[index - 1];
        if (coilTemperature >= lowerTemperature) {
            return lowerFactor + (upperFactor - lowerFactor) * (coilTemperature - lowerTemperature) / (upperTemperature - lowerTemperature);
        }
    }
    return undefined;
}

function findDtUnits() {
    resultsTables.dt.units = [];
    resultsTables.dt.selectedKey = null;
    addToQuoteButton.disabled = true;
    dtResultsRows.replaceChildren();
    const invalidDesignInput = btrDesignInputs.find(input => !input.checkValidity());
    if (invalidDesignInput) {
        invalidDesignInput.reportValidity();
        dtResultsStatus.textContent = "Enter valid values for all four DT/DTX design inputs.";
        return;
    }
    if (!areBtrDesignInputsPopulated()) {
        dtResultsStatus.textContent = "Enter Room Load and Target TD to search for DT/DTX units.";
        return;
    }
    const selections = [dtRefrigerantSelect, dtCoilMaterialSelect, dtDefrostTypeSelect, dtRefrigerantFeedSelect];
    const invalidSelectionInput = selections.find(input => !input.checkValidity());
    if (invalidSelectionInput) {
        invalidSelectionInput.reportValidity();
        dtResultsStatus.textContent = "Choose a DT/DTX refrigerant, coil material, defrost type and refrigerant feed.";
        return;
    }
    const invalidFilterInput = [dtCapacityUnderInput, dtCapacityOverInput].find(input =>
        !input.checkValidity() || input.value.trim() === ""
    );
    if (invalidFilterInput) {
        invalidFilterInput.reportValidity();
        dtResultsStatus.textContent = "Enter valid capacity tolerance filters.";
        return;
    }

    const roomLoad = Number(roomLoadInput.value);
    const targetTd = Number(targetTdInput.value);
    const evaporatorCount = Number(numberOfEvaporatorsInput.value);
    const targetCapacity = roomLoad * 12000 / targetTd / evaporatorCount;
    if (!Number.isFinite(targetCapacity) || targetCapacity <= 0) {
        dtResultsStatus.textContent = "Enter a Room Load and Target TD that produce a positive target capacity per coil.";
        return;
    }
    const availableUnits = window.selectSgsDtRatings;
    const pricingData = window.selectSgsDtProductPricing;
    if (!Array.isArray(availableUnits) || availableUnits.length === 0 || !window.selectSgsDtCapacityCorrections || !pricingData) {
        dtResultsStatus.textContent = "DT/DTX rating data could not be loaded. Refresh the page and try again.";
        console.error("DT rating, correction or pricing data could not be loaded.");
        return;
    }

    // Wet ratings are valid at suction temperatures of 25°F and above; frosted ratings below 25°F (ES 14602.6 section 1.8.7).
    const roomTemperature = Number(roomTemperatureInput.value);
    const targetCoilTemperature = roomTemperature - targetTd;
    const coilRatingCondition = targetCoilTemperature >= 25 ? "WET" : "Frosted";
    if (targetCoilTemperature < -50) {
        dtResultsStatus.textContent = "DT/DTX ratings are not available for suction temperatures below -50°F.";
        return;
    }
    const coilMaterial = dtCoilMaterialSelect.value;
    const refrigerantFeed = dtRefrigerantFeedSelect.value;
    const defrostType = dtDefrostTypeSelect.value;
    const ratingKey = (coilRatingCondition === "WET" ? "wet" : "frosted") + (refrigerantFeed === "DX" ? "Dx" : "Rec");
    const minimumDifference = Number(dtCapacityUnderInput.value);
    const maximumDifference = Number(dtCapacityOverInput.value);
    const fpiFilter = window.selectSgsMultiFilter.list(dtFpiFilterSelect.value)?.map(Number) ?? null;
    const rowsFilter = window.selectSgsMultiFilter.list(dtRowsFilterSelect.value)?.map(Number) ?? null;
    const seriesFilter = window.selectSgsMultiFilter.list(dtSeriesFilterSelect.value);
    const tubeFilter = window.selectSgsMultiFilter.list(dtTubeFilterSelect.value);
    const maximumFaceVelocity = roomTemperature > 34 ? 630 : Infinity;
    // Hot gas reheat (same process as the BTR): the coil is rated with the selected rows, but the unit is the
    // same model with two more rows, so air flow, face velocity, geometry and price come from that model.
    const hasReheat = dtReheatCoilSelect.value === "HGR";
    // Only DX-frosted ratings are corrected for low suction temperature.
    const lowSuctionFactor = coilRatingCondition === "Frosted" && refrigerantFeed === "DX"
        ? getDtLowSuctionFactor(targetCoilTemperature)
        : 1;
    if (!Number.isFinite(lowSuctionFactor)) {
        dtResultsStatus.textContent = "The DT/DTX low suction temperature correction factor could not be determined.";
        return;
    }

    resultsTables.dt.units = availableUnits.flatMap(unit => {
        // 5/8" tube units are stainless only; other materials are 3/4" tube.
        if (!Number.isFinite(unit.weightsLb?.[coilMaterial]) || tubeFilter && !tubeFilter.includes(unit.tube)) return [];
        if (seriesFilter && !seriesFilter.includes(unit.series)) return [];
        if (fpiFilter !== null && !fpiFilter.includes(unit.finsPerInch)) return [];
        if (rowsFilter !== null && !rowsFilter.includes(unit.rowsDeep)) return [];
        const ratedCapacity = unit[ratingKey];
        if (!Number.isFinite(ratedCapacity) || !Number.isFinite(unit.faceVelocityFpm)) return [];
        const physicalUnit = hasReheat
            ? availableUnits.find(candidate =>
                candidate.series === unit.series && candidate.tube === unit.tube && candidate.fans === unit.fans &&
                candidate.fanHp === unit.fanHp && candidate.finsPerInch === unit.finsPerInch &&
                candidate.rowsDeep === unit.rowsDeep + 2 && Number.isFinite(candidate.weightsLb?.[coilMaterial]))
            : unit;
        if (!physicalUnit) return [];
        if (!Number.isFinite(physicalUnit.faceVelocityFpm) || physicalUnit.faceVelocityFpm > maximumFaceVelocity) return [];
        const appliedCapacityCorrections = lowSuctionFactor === 1
            ? []
            : [{ label: "Low suction temperature (DX frosted)", factor: lowSuctionFactor }];
        const coilCapacity = ratedCapacity * lowSuctionFactor;
        const capacityDifference = (coilCapacity - targetCapacity) / targetCapacity * 100;
        if (capacityDifference < minimumDifference || capacityDifference > maximumDifference) return [];

        const pricingModel = `${physicalUnit.series}${physicalUnit.tube === "C" ? "5" : ""}${coilMaterialCodes[coilMaterial]}${physicalUnit.fans}-${physicalUnit.model.split("-")[1]}`;
        const pricing = pricingData.models[pricingModel];
        const listPrice = pricing?.basePrices?.[dtDefrostPriceKeys[defrostType]];
        // Units that cannot be priced for the selected material and defrost type are not offered.
        if (!Number.isFinite(listPrice)) return [];
        return [{
            ...unit,
            model: `${unit.series}-${unit.model}`,
            displayModel: `${unit.series}${unit.tube}${coilMaterialCodes[coilMaterial]}${unit.model}`,
            key: `${unit.series}|${unit.model}|${unit.tube}`,
            ...(hasReheat ? {
                reheatCoil: "HGR",
                reheatModel: `${physicalUnit.series}-${physicalUnit.model}`,
                airFlowCfm: physicalUnit.airFlowCfm,
                faceArea: physicalUnit.faceArea,
                surfaceAreaSqFt: physicalUnit.surfaceAreaSqFt,
                coilVolumeFt3: physicalUnit.coilVolumeFt3
            } : {}),
            coilMaterial,
            refrigerant: dtRefrigerantSelect.value,
            refrigerantFeed,
            defrostType,
            pricingModel,
            listPrice,
            coilCapacity,
            ...getResultTonnage(coilCapacity, physicalUnit.airFlowCfm),
            capacityCorrectionFactor: lowSuctionFactor,
            appliedCapacityCorrections,
            capacityDifference,
            coilRatingCondition,
            faceVelocity: physicalUnit.faceVelocityFpm,
            faceVelocityFpm: physicalUnit.faceVelocityFpm,
            fanHpTotal: unit.fans * unit.fanHp,
            fanHpLabel: `${unit.fans} x ${unit.fanHpText}`,
            coilWeightLb: physicalUnit.weightsLb[coilMaterial],
            esp: 0,
            dimensionsIn: window.selectSgsDtDimensions?.[unit.series]?.[String(unit.fans)] ?? null
        }];
    });

    resultsTables.dt.render();
    const dtNotes = [
        targetTd > 20 ? "DT/DTX ratings are valid for TDs of 20°F or less." : "",
        hasReheat ? "HGR adds two rows to the selected coil, so it is unavailable for 8-row and 6 FPI coils (no 10-row or 8-row 6 FPI data)." : "",
        resultsTables.dt.units.some(unit => unit.tube === "C")
            ? "5/8\" tube air flow, face velocity and surface area are copied from the 3/4\" coil and are pending factory review." : ""
    ].filter(Boolean);
    dtResultsStatus.textContent = resultsTables.dt.units.length
        ? dtNotes.length ? `Note: ${dtNotes.join(" ")}` : ""
        : `No DT/DTX coils match the selected capacity range and ${coilRatingCondition} rating condition.${hasReheat ? " " + dtNotes.filter(note => note.startsWith("HGR")).join(" ") : ""}`;
}

function renderMatchingUnits(result) {
    const { minimumCapacity, maximumCapacity, correctionFactor } = currentResultDetails;
    const resultColumns = getResultColumns();
    const column = resultColumns.find(item => item.key === sortKey) ?? resultColumns[0];
    const directionMultiplier = sortDirection === "asc" ? 1 : -1;
    const sortedUnits = [...matchingUnits].sort((a, b) => {
        const aValue = a[sortKey];
        const bValue = b[sortKey];

        if (aValue == null || bValue == null) {
            return aValue == null ? (bValue == null ? 0 : 1) : -1;
        }

        const comparison = column.type === "number"
            ? aValue - bValue
            : String(aValue).localeCompare(String(bValue), undefined, { numeric: true });
        return comparison * directionMultiplier;
    });

    result.innerHTML = `
        <h3>Matching Units</h3>
        <p>Capacity range: ${minimumCapacity.toLocaleString()}–${maximumCapacity.toLocaleString()} MBH</p>
        <p>Correction factor: ${correctionFactor.toFixed(3)}</p>
        ${sortedUnits.length
            ? `<table>
                <thead><tr>${resultColumns.map(item => {
                    const isSorted = item.key === sortKey;
                    const heading = item.unit
                        ? `${item.label}<br><span class="table-unit">(${item.unit})</span>`
                        : item.label;
                    const indicator = isSorted ? (sortDirection === "asc" ? " ▲" : " ▼") : "";
                    return `<th scope="col" aria-sort="${isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}"><button type="button" data-sort-key="${item.key}" aria-label="Sort by ${item.label}, ${isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : "ascending"}">${heading}${indicator}</button></th>`;
                }).join("")}</tr></thead>
                <tbody>${sortedUnits.map(unit =>
                    `<tr data-unit-model="${unit.model}" data-cell-count="${unit.cellCount}" tabindex="0" aria-selected="${unit.model === selectedUnitModel && unit.cellCount === selectedCellCount}">${resultColumns.map(item => {
                        const value = unit[item.key];
                        const displayValue = item.key === "listPrice"
                            ? value == null ? "N/A" : formatCurrency(value)
                            : item.key === "capacityPercent"
                            ? `${value.toFixed(1)}%`
                            : typeof value === "number"
                                ? value.toLocaleString(undefined, { maximumFractionDigits: item.key === "baseHor" || item.key === "correctedHor" ? 0 : 1 })
                                : value ?? "N/A";
                        return `<td>${displayValue}</td>`;
                    }).join("")}</tr>`
                ).join("")}</tbody>
            </table>`
            : "<p>No cell configurations match the selected capacity range.</p>"}
    `;
    document.getElementById("add-to-quote").disabled =
        !selectedUnitModel || !selectedCellCount || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100;
}

document.getElementById("result").addEventListener("click", event => {
    const button = event.target.closest("button[data-sort-key]");
    if (button) {
        const selectedKey = button.dataset.sortKey;
        if (selectedKey === sortKey) {
            sortDirection = sortDirection === "asc" ? "desc" : "asc";
        } else {
            sortKey = selectedKey;
            sortDirection = "asc";
        }

        renderMatchingUnits(document.getElementById("result"));
        return;
    }

    const row = event.target.closest("tbody tr[data-unit-model]");
    if (row) selectMatchingUnit(row.dataset.unitModel, Number(row.dataset.cellCount));
});

document.getElementById("result").addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") &&
        event.target.matches("tbody tr[data-unit-model]")) {
        event.preventDefault();
        selectMatchingUnit(event.target.dataset.unitModel, Number(event.target.dataset.cellCount));
    }
});

productLineSelect.addEventListener("change", () => {
    setProductLine(productLineSelect.value);
    clearBtrResults();
    clearStcResults();
    clearCfResults();
    clearFlResults();
    clearDtResults();
    selectedUnitModel = null;
    selectedCellCount = null;
    matchingUnits = [];
    currentResultDetails = null;
    sortKey = "listPrice";
    sortDirection = "asc";
    document.getElementById("add-to-quote").disabled = true;
    document.getElementById("result").textContent =
        activeProductLine === "BTR"
            ? "Enter the BTR design conditions and click Find Unit."
            : activeProductLine === "STC"
            ? "Enter the STC design conditions and click Find Units."
            : activeProductLine === "CF"
            ? "Enter the CF design conditions and click Find Units."
            : activeProductLine === "FL"
            ? "Enter the FL design conditions and click Find Units."
            : activeProductLine === "DT"
            ? "Enter the DT/DTX design conditions and click Find Units."
            : activeProductLine === "PCD"
            ? "Enter the PC/PF/PH design conditions and click Find Units."
            : `Enter design conditions and click Find Unit to search ${activeProductLine} models.`;
});

for (const input of document.querySelectorAll("#Capacity, #max-cells, #Refrigerant, #Condensing\\ Temperature, #Wet\\ Bulb\\ Temperature, #Motor\\ Voltage, #Upper\\ Tolerance, #Lower\\ Tolerance, #room-load, #number-of-evaporators, #room-temperature, #target-td, #btr-refrigerant, #coil-material, #defrost-type, #refrigerant-feed, #reheat-coil, #btr-capacity-under, #btr-capacity-over, #stc-refrigerant, #stc-coil-material, #stc-defrost-type, #stc-refrigerant-feed, #stc-capacity-under, #stc-capacity-over, #stc-fpi-filter, #cf-refrigerant, #cf-coil-material, #cf-defrost-type, #cf-refrigerant-feed, #cf-esp, #cf-capacity-under, #cf-capacity-over, #cf-fpi-filter, #cf-tube-filter, #fl-refrigerant, #fl-coil-material, #fl-defrost-type, #fl-refrigerant-feed, #fl-esp, #fl-capacity-under, #fl-capacity-over, #fl-fpi-filter, #fl-tube-filter, #dt-refrigerant, #dt-coil-material, #dt-defrost-type, #dt-refrigerant-feed, #dt-reheat-coil, #dt-capacity-under, #dt-capacity-over, #dt-fpi-filter, #dt-rows-filter, #dt-series-filter, #dt-tube-filter, #pcd-arrangement, #pcd-refrigerant, #pcd-coil-material, #pcd-defrost-type, #pcd-refrigerant-feed, #pcd-reheat-coil, #pcd-esp, #pcd-capacity-under, #pcd-capacity-over, #pcd-fpi-filter, #pcd-rows-filter, #pcd-tube-filter, #pcd-rpm-filter")) {
    for (const eventName of ["input", "change"]) {
        input.addEventListener(eventName, () => {
            if (input.matches("[data-btr-design-input]")) {
                if (input === targetTdInput) {
                    input.setCustomValidity(Number(input.value) > 0 ? "" : "Target TD must be greater than zero.");
                }
                input.dataset.populated = String(input.value.trim() !== "" && input.checkValidity());
                updateBtrSelectionVisibility();
                clearBtrResults();
                clearStcResults();
                clearCfResults();
                clearFlResults();
                clearDtResults();
                clearPcdResults();
            } else if (input.matches("#btr-refrigerant, #coil-material, #defrost-type, #refrigerant-feed, #reheat-coil")) {
                updateBtrSelectionVisibility();
                clearBtrResults();
            } else if (input.matches("#btr-capacity-under, #btr-capacity-over")) {
                clearBtrResults();
            } else if (input.matches("#stc-refrigerant, #stc-coil-material, #stc-defrost-type, #stc-refrigerant-feed")) {
                updateBtrSelectionVisibility();
                clearStcResults();
            } else if (input.matches("#stc-capacity-under, #stc-capacity-over, #stc-fpi-filter")) {
                clearStcResults();
            } else if (input.matches("#cf-refrigerant, #cf-coil-material, #cf-defrost-type, #cf-refrigerant-feed, #cf-esp")) {
                updateBtrSelectionVisibility();
                clearCfResults();
            } else if (input.matches("#cf-capacity-under, #cf-capacity-over, #cf-fpi-filter, #cf-tube-filter")) {
                clearCfResults();
            } else if (input.matches("#fl-refrigerant, #fl-coil-material, #fl-defrost-type, #fl-refrigerant-feed, #fl-esp")) {
                updateBtrSelectionVisibility();
                clearFlResults();
            } else if (input.matches("#fl-capacity-under, #fl-capacity-over, #fl-fpi-filter, #fl-tube-filter")) {
                clearFlResults();
            } else if (input.matches("#dt-refrigerant, #dt-coil-material, #dt-defrost-type, #dt-refrigerant-feed, #dt-reheat-coil")) {
                syncDtSelectionOptions();
                updateBtrSelectionVisibility();
                clearDtResults();
            } else if (input.matches("#dt-capacity-under, #dt-capacity-over, #dt-fpi-filter, #dt-rows-filter, #dt-series-filter, #dt-tube-filter")) {
                clearDtResults();
            } else if (input.matches("#pcd-arrangement, #pcd-refrigerant, #pcd-coil-material, #pcd-defrost-type, #pcd-refrigerant-feed, #pcd-reheat-coil, #pcd-esp")) {
                window.selectSgsPcdSearch.syncOptions();
                updateBtrSelectionVisibility();
                clearPcdResults();
            } else if (input.matches("#pcd-capacity-under, #pcd-capacity-over, #pcd-fpi-filter, #pcd-rows-filter, #pcd-tube-filter, #pcd-rpm-filter")) {
                clearPcdResults();
            }
            if (!selectedUnitModel) return;
            selectedUnitModel = null;
            selectedCellCount = null;
            if (currentResultDetails) renderMatchingUnits(document.getElementById("result"));
        });
    }
}

document.getElementById("btr-find-units").addEventListener("click", findBtrUnits);
document.getElementById("stc-find-units").addEventListener("click", findStcUnits);
document.getElementById("cf-find-units").addEventListener("click", findCfUnits);
document.getElementById("fl-find-units").addEventListener("click", findFlUnits);
document.getElementById("dt-find-units").addEventListener("click", findDtUnits);
document.getElementById("pcd-find-units").addEventListener("click", () => window.selectSgsPcdSearch.find());

function selectMatchingUnit(model, cellCount) {
    selectedUnitModel = model;
    selectedCellCount = cellCount;
    renderMatchingUnits(document.getElementById("result"));
}

document.getElementById("add-to-quote").addEventListener("click", () => {
    if (activeProductLine === "CF") {
        const selectedUnit = resultsTables.cf.units.find(unit => unit.key === resultsTables.cf.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "CF",
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                rhCount: Number(rhCountInput.value),
                lhCount: Number(lhCountInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                targetCoilTemperature: roomTemperature - targetTd,
                capacityUnder: Number(cfCapacityUnderInput.value),
                capacityOver: Number(cfCapacityOverInput.value),
                fpiFilter: cfFpiFilterSelect.value,
                tubeFilter: cfTubeFilterSelect.value,
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            cfResultsStatus.textContent = "The selected CF unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected CF unit to quote.", error);
        }
        return;
    }

    if (activeProductLine === "PCD") {
        const selectedUnit = resultsTables.pcd.units.find(unit => unit.key === resultsTables.pcd.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "PCD",
                motorVoltage: motorVoltageSelect.value,
                ...(() => {
                    const motor = window.selectSgsPcd.getMotor(selectedUnit.arrangement, motorVoltageSelect.value, selectedUnit.fanHp, selectedUnit.fanRpm);
                    return {
                        motorFlaPerFan: motor?.amps,
                        motorDescription: motor?.description,
                        motorWiring: motor?.wiring,
                        fanType: window.selectSgsPcd.fanType
                    };
                })(),
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                rhCount: Number(rhCountInput.value),
                lhCount: Number(lhCountInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                targetCoilTemperature: roomTemperature - targetTd,
                ...window.selectSgsPcdSearch.getFormState(),
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            pcdResultsStatus.textContent = "The selected PC/PF/PH unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected PC/PF/PH unit to quote.", error);
        }
        return;
    }

    if (activeProductLine === "DT") {
        const selectedUnit = resultsTables.dt.units.find(unit => unit.key === resultsTables.dt.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "DT",
                motorVoltage: motorVoltageSelect.value,
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                rhCount: Number(rhCountInput.value),
                lhCount: Number(lhCountInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                targetCoilTemperature: roomTemperature - targetTd,
                capacityUnder: Number(dtCapacityUnderInput.value),
                capacityOver: Number(dtCapacityOverInput.value),
                fpiFilter: dtFpiFilterSelect.value,
                rowsFilter: dtRowsFilterSelect.value,
                seriesFilter: dtSeriesFilterSelect.value,
                tubeFilter: dtTubeFilterSelect.value,
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            dtResultsStatus.textContent = "The selected DT/DTX unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected DT/DTX unit to quote.", error);
        }
        return;
    }

    if (activeProductLine === "FL") {
        const selectedUnit = resultsTables.fl.units.find(unit => unit.key === resultsTables.fl.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "FL",
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                rhCount: Number(rhCountInput.value),
                lhCount: Number(lhCountInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                targetCoilTemperature: roomTemperature - targetTd,
                capacityUnder: Number(flCapacityUnderInput.value),
                capacityOver: Number(flCapacityOverInput.value),
                fpiFilter: flFpiFilterSelect.value,
                tubeFilter: flTubeFilterSelect.value,
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            flResultsStatus.textContent = "The selected FL unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected FL unit to quote.", error);
        }
        return;
    }

    if (activeProductLine === "STC") {
        const selectedUnit = resultsTables.stc.units.find(unit => unit.model === resultsTables.stc.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "STC",
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                targetCoilTemperature: roomTemperature - targetTd,
                capacityUnder: Number(stcCapacityUnderInput.value),
                capacityOver: Number(stcCapacityOverInput.value),
                fpiFilter: stcFpiFilterSelect.value,
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            stcResultsStatus.textContent = "The selected STC unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected STC unit to quote.", error);
        }
        return;
    }

    if (activeProductLine === "BTR") {
        const selectedUnit = resultsTables.btr.units.find(unit => unit.model === resultsTables.btr.selectedKey);
        if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
            return;
        }

        try {
            const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
            const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
            const unitRow = unitRows[quoteUnitNumber - 1] || {};
            const roomTemperature = Number(roomTemperatureInput.value);
            const targetTd = Number(targetTdInput.value);
            savedUnits[quoteUnitNumber] = {
                ...selectedUnit,
                productLine: "BTR",
                price: selectedUnit.listPrice,
                cellCount: 1,
                roomLoad: Number(roomLoadInput.value),
                numberOfEvaporators: Number(numberOfEvaporatorsInput.value),
                roomTemperature,
                targetTd,
                targetCapacity: Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value),
                refrigerant: document.getElementById("btr-refrigerant").value,
                coilMaterial: document.getElementById("coil-material").value,
                defrostType: document.getElementById("defrost-type").value,
                refrigerantFeed: document.getElementById("refrigerant-feed").value,
                coilRatingCondition: roomTemperature - targetTd > 25 ? "WET" : "Frosted",
                motorVoltage: motorVoltageSelect.value,
                capacityUnder: Number(btrCapacityUnderInput.value),
                capacityOver: Number(btrCapacityOverInput.value),
                location: unitRow.location || "",
                tag: unitRow.tag || ""
            };
            sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
            window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
        } catch (error) {
            btrResultsStatus.textContent = "The selected BTR unit could not be added to the quote. Check your browser storage settings and try again.";
            console.error("Could not save selected BTR unit to quote.", error);
        }
        return;
    }

    const selectedUnit = matchingUnits.find(unit =>
        unit.model === selectedUnitModel && unit.cellCount === selectedCellCount
    );
    if (!selectedUnit || !Number.isInteger(quoteUnitNumber) || quoteUnitNumber < 1 || quoteUnitNumber > 100) {
        return;
    }

    try {
        const pricing = window.selectSgsProductPricing?.models?.[selectedUnit.model];
        if (!pricing || !Number.isFinite(pricing.basePrice)) {
            const result = document.getElementById("result");
            const message = document.createElement("p");
            message.setAttribute("role", "alert");
            message.textContent = `Pricing is unavailable for model ${selectedUnit.model}. Refresh the page or contact support.`;
            result.prepend(message);
            return;
        }
        const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
        const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
        const unitRow = unitRows[quoteUnitNumber - 1] || {};
        savedUnits[quoteUnitNumber] = {
            ...selectedUnit,
            productLine: activeProductLine,
            price: pricing.basePrice,
            cellCount: selectedUnit.cellCount,
            maxCellCount: Number(document.getElementById("max-cells").value),
            refrigerant: document.getElementById("Refrigerant").value,
            motorVoltage: document.getElementById("Motor Voltage").value,
            requiredCapacity: Number(document.getElementById("Capacity").value),
            condensingTemperature: Number(document.getElementById("Condensing Temperature").value),
            wetBulbTemperature: Number(document.getElementById("Wet Bulb Temperature").value),
            lowerTolerance: Number(document.getElementById("Lower Tolerance").value),
            upperTolerance: Number(document.getElementById("Upper Tolerance").value),
            searchSortKey: sortKey,
            searchSortDirection: sortDirection,
            location: unitRow.location || "",
            tag: unitRow.tag || ""
        };
        sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(savedUnits));
        window.location.href = `index.html?unit=${quoteUnitNumber}&added=1`;
    } catch (error) {
        const result = document.getElementById("result");
        const message = document.createElement("p");
        message.setAttribute("role", "alert");
        message.textContent = "The selected unit could not be added to the quote. Check your browser storage settings and try again.";
        result.prepend(message);
        console.error("Could not save selected unit to quote.", error);
    }
});

function findUnit() {

    selectedUnitModel = null;
    selectedCellCount = null;
    document.getElementById("add-to-quote").disabled = true;
    const result = document.getElementById("result");
    if (activeProductLine === "BTR") {
        findBtrUnits();
        return;
    }
    if (activeProductLine === "STC") {
        findStcUnits();
        return;
    }

    const capacity = Number(document.getElementById("Capacity").value);
    const maxCellCount = Number(document.getElementById("max-cells").value);
    const condensingTemperatureInput = document.getElementById("Condensing Temperature").value;
    const wetBulbTemperatureInput = document.getElementById("Wet Bulb Temperature").value;
    const condensingTemperature = Number(condensingTemperatureInput);
    const wetBulbTemperature = Number(wetBulbTemperatureInput);
    const lowerTolerance = Number(document.getElementById("Lower Tolerance").value);
    const upperTolerance = Number(document.getElementById("Upper Tolerance").value);

    if (!Number.isFinite(capacity) || capacity <= 0 ||
        !Number.isSafeInteger(maxCellCount) || maxCellCount < 1 ||
        condensingTemperatureInput.trim() === "" || !Number.isFinite(condensingTemperature) ||
        wetBulbTemperatureInput.trim() === "" || !Number.isFinite(wetBulbTemperature) ||
        !Number.isFinite(lowerTolerance) || !Number.isFinite(upperTolerance) ||
        lowerTolerance < -100 || lowerTolerance > 0 ||
        upperTolerance < 0 || lowerTolerance > upperTolerance) {
        result.textContent =
            "Enter a capacity greater than zero, a maximum cell count of at least 1, valid CT and WB values, a lower tolerance from -100% to 0%, and a nonnegative upper tolerance.";
        return;
    }

    const correctionFactor = getCorrectionFactor(condensingTemperature, wetBulbTemperature);
    const minimumCapacity = capacity * (1 + lowerTolerance / 100);
    const maximumCapacity = capacity * (1 + upperTolerance / 100);
    const availableUnits = activeProductLine === "DTC" ? window.dtcUnits : iecUnits;
    if (!Array.isArray(availableUnits) || availableUnits.length === 0) {
        result.textContent = `${activeProductLine} model ratings could not be loaded. Refresh the page and try again.`;
        return;
    }
    const pricingModels = window.selectSgsProductPricing?.models ?? {};
    matchingUnits = availableUnits.flatMap(unit => {
        const perCellCorrectedHor = unit.baseHor / correctionFactor;
        const firstCellCount = Math.max(1, Math.ceil(minimumCapacity / perCellCorrectedHor));
        const lastCellCount = Math.min(maxCellCount, Math.floor(maximumCapacity / perCellCorrectedHor));
        const model = {
            ...unit,
            ...(activeProductLine === "IEC" ? unitSpecifications.get(unit.model) : {}),
            ...(activeProductLine === "IEC" ? { r717ChargeLb: r717Charges.get(unit.model) } : {}),
            ...(activeProductLine === "IEC" ? window.iecEngineeringDetails?.[unit.model] : {}),
            productLine: activeProductLine
        };
        const solutions = [];
        for (let cellCount = firstCellCount; cellCount <= lastCellCount;) {
            const correctedHor = perCellCorrectedHor * cellCount;
            solutions.push({
                ...model,
                cellCount,
                baseHor: unit.baseHor * cellCount,
                correctedHor,
                capacityPercent: correctedHor / capacity * 100,
                listPrice: Number.isFinite(pricingModels[unit.model]?.basePrice)
                    ? pricingModels[unit.model].basePrice * cellCount
                    : null,
                ...(model.r717Tons === undefined ? {} : { r717Tons: model.r717Tons * cellCount }),
                ...(model.airFlowCfm === undefined ? {} : { airFlowCfm: model.airFlowCfm * cellCount }),
                ...(model.internalCoilVolume === undefined ? {} : { internalCoilVolume: model.internalCoilVolume * cellCount }),
                ...(model.r717ChargeLb === undefined ? {} : { r717ChargeLb: model.r717ChargeLb * cellCount }),
                ...(model.shippingWeightLb === undefined ? {} : { shippingWeightLb: model.shippingWeightLb * cellCount }),
                ...(model.operatingWeightLb === undefined ? {} : { operatingWeightLb: model.operatingWeightLb * cellCount })
            });
            if (cellCount === lastCellCount) break;
            cellCount++;
        }
        return solutions;
    }).filter(unit =>
        unit.correctedHor >= minimumCapacity &&
        unit.correctedHor <= maximumCapacity
    );

    selectedUnitModel = null;
    selectedCellCount = null;
    sortKey = "listPrice";
    sortDirection = "asc";
    currentResultDetails = { minimumCapacity, maximumCapacity, correctionFactor };
    renderMatchingUnits(result);
}

if (Number.isInteger(quoteUnitNumber) && quoteUnitNumber >= 1 && quoteUnitNumber <= 100) {
    try {
        const savedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
        const savedUnit = savedUnits[quoteUnitNumber];
        if (savedUnit) {
            setProductLine(savedUnit.productLine);
            if (["BTR", "STC", "CF", "FL", "DT", "PCD"].includes(savedUnit.productLine)) {
                preferredMotorVoltage = savedUnit.motorVoltage ?? null;
                roomLoadInput.value = String(savedUnit.roomLoad ?? "");
                numberOfEvaporatorsInput.value = String(savedUnit.numberOfEvaporators ?? 1);
                lhCountInput.value = String(savedUnit.lhCount ?? 0);
                syncHandCounts("lh");
                roomTemperatureInput.value = String(savedUnit.roomTemperature ?? 0);
                targetTdInput.value = String(savedUnit.targetTd ?? "");
                targetTdInput.setCustomValidity(Number(targetTdInput.value) > 0 ? "" : "Target TD must be greater than zero.");
                for (const input of btrDesignInputs) {
                    input.dataset.populated = String(
                        input.id === "number-of-evaporators" || input.id === "room-temperature" ||
                        input.value.trim() !== "" && input.checkValidity()
                    );
                }
                updateBtrSelectionVisibility();
                if (savedUnit.productLine === "BTR") {
                    document.getElementById("btr-refrigerant").value = savedUnit.refrigerant ?? "R717";
                    document.getElementById("coil-material").value = savedUnit.coilMaterial ?? "";
                    document.getElementById("defrost-type").value = savedUnit.defrostType ?? "";
                    document.getElementById("refrigerant-feed").value = savedUnit.refrigerantFeed ?? "";
                    document.getElementById("reheat-coil").value = savedUnit.reheatCoil ?? "";
                    btrCapacityUnderInput.value = String(savedUnit.capacityUnder ?? -15);
                    btrCapacityOverInput.value = String(savedUnit.capacityOver ?? 15);
                    updateBtrSelectionVisibility();
                    findBtrUnits();
                    if (resultsTables.btr.units.some(unit => unit.model === savedUnit.model)) {
                        resultsTables.btr.select(savedUnit.model);
                    }
                } else if (savedUnit.productLine === "CF") {
                    cfCoilMaterialSelect.value = savedUnit.coilMaterial ?? "SS";
                    cfDefrostTypeSelect.value = savedUnit.defrostType ?? "A";
                    cfRefrigerantSelect.value = savedUnit.refrigerant ?? "R717";
                    cfRefrigerantFeedSelect.value = savedUnit.refrigerantFeed ?? "RB";
                    cfEspSelect.value = String(savedUnit.esp ?? 0);
                    cfCapacityUnderInput.value = String(savedUnit.capacityUnder ?? -15);
                    cfCapacityOverInput.value = String(savedUnit.capacityOver ?? 15);
                    cfFpiFilterSelect.value = savedUnit.fpiFilter ?? "";
                    cfTubeFilterSelect.value = savedUnit.tubeFilter ?? "";
                    updateBtrSelectionVisibility();
                    findCfUnits();
                    if (resultsTables.cf.units.some(unit => unit.key === savedUnit.key)) {
                        resultsTables.cf.select(savedUnit.key);
                    }
                } else if (savedUnit.productLine === "DT") {
                    dtRefrigerantSelect.value = savedUnit.refrigerant ?? "R717";
                    syncDtSelectionOptions();
                    dtCoilMaterialSelect.value = savedUnit.coilMaterial ?? "SS";
                    syncDtSelectionOptions();
                    dtDefrostTypeSelect.value = savedUnit.defrostType ?? "A";
                    dtRefrigerantFeedSelect.value = savedUnit.refrigerantFeed ?? "RB";
                    dtReheatCoilSelect.value = savedUnit.reheatCoil ?? "";
                    dtCapacityUnderInput.value = String(savedUnit.capacityUnder ?? -15);
                    dtCapacityOverInput.value = String(savedUnit.capacityOver ?? 15);
                    dtFpiFilterSelect.value = savedUnit.fpiFilter ?? "";
                    dtRowsFilterSelect.value = savedUnit.rowsFilter ?? "";
                    dtSeriesFilterSelect.value = savedUnit.seriesFilter ?? "";
                    dtTubeFilterSelect.value = savedUnit.tubeFilter ?? "";
                    updateBtrSelectionVisibility();
                    findDtUnits();
                    if (resultsTables.dt.units.some(unit => unit.key === savedUnit.key)) {
                        resultsTables.dt.select(savedUnit.key);
                    }
                } else if (savedUnit.productLine === "PCD") {
                    window.selectSgsPcdSearch.restore(savedUnit);
                } else if (savedUnit.productLine === "FL") {
                    flCoilMaterialSelect.value = savedUnit.coilMaterial ?? "SS";
                    flDefrostTypeSelect.value = savedUnit.defrostType ?? "A";
                    flRefrigerantSelect.value = savedUnit.refrigerant ?? "R717";
                    flRefrigerantFeedSelect.value = savedUnit.refrigerantFeed ?? "RB";
                    flEspSelect.value = String(savedUnit.esp ?? 0);
                    flCapacityUnderInput.value = String(savedUnit.capacityUnder ?? -15);
                    flCapacityOverInput.value = String(savedUnit.capacityOver ?? 15);
                    flFpiFilterSelect.value = savedUnit.fpiFilter ?? "";
                    flTubeFilterSelect.value = savedUnit.tubeFilter ?? "";
                    updateBtrSelectionVisibility();
                    findFlUnits();
                    if (resultsTables.fl.units.some(unit => unit.key === savedUnit.key)) {
                        resultsTables.fl.select(savedUnit.key);
                    }
                } else {
                    stcCoilMaterialSelect.value = savedUnit.coilMaterial ?? "SS";
                    stcDefrostTypeSelect.value = savedUnit.defrostType ?? "A";
                    stcRefrigerantSelect.value = savedUnit.refrigerant ?? "R717";
                    stcRefrigerantFeedSelect.value = savedUnit.refrigerantFeed === "FLOODED" || savedUnit.refrigerantFeed === "DX"
                        ? savedUnit.refrigerantFeed
                        : "RECIRC";
                    stcCapacityUnderInput.value = String(savedUnit.capacityUnder ?? -15);
                    stcCapacityOverInput.value = String(savedUnit.capacityOver ?? 15);
                    stcFpiFilterSelect.value = savedUnit.fpiFilter ?? "";
                    updateBtrSelectionVisibility();
                    findStcUnits();
                    if (resultsTables.stc.units.some(unit => unit.model === savedUnit.model)) {
                        resultsTables.stc.select(savedUnit.model);
                    }
                }
            } else {
                document.getElementById("Capacity").value = String(savedUnit.requiredCapacity ?? "");
                document.getElementById("Refrigerant").value = savedUnit.refrigerant ?? "R717";
                document.getElementById("Condensing Temperature").value = String(savedUnit.condensingTemperature ?? "");
                document.getElementById("Wet Bulb Temperature").value = String(savedUnit.wetBulbTemperature ?? "");
                document.getElementById("Motor Voltage").value = savedUnit.motorVoltage ?? "460/3/60";
                document.getElementById("Lower Tolerance").value = String(savedUnit.lowerTolerance ?? -10);
                document.getElementById("Upper Tolerance").value = String(savedUnit.upperTolerance ?? 10);
                document.getElementById("max-cells").value = String(savedUnit.maxCellCount ?? 99);

                findUnit();
                const savedCellCount = Number(savedUnit.cellCount ?? 1);
                if (matchingUnits.some(unit => unit.model === savedUnit.model && unit.cellCount === savedCellCount)) {
                    selectedUnitModel = savedUnit.model;
                    selectedCellCount = savedCellCount;
                    sortKey = getResultColumns().some(column => column.key === savedUnit.searchSortKey)
                        ? savedUnit.searchSortKey
                        : "listPrice";
                    sortDirection = savedUnit.searchSortDirection === "desc" ? "desc" : "asc";
                    renderMatchingUnits(document.getElementById("result"));
                }
            }
        }
    } catch (error) {
        const result = document.getElementById("result");
        result.textContent = "The saved unit design could not be restored. Enter the design conditions and click Find Unit.";
        console.error("Could not restore saved unit design.", error);
    }
}
