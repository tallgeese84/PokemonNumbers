How the sea friends in assets/sea were made from "Animals Of The Sea" by The WarVet (CC BY 4.0, https://skfb.ly/owVnq):

1. `python3 -I extract.py <unzipped pack> raw` – each creature's shape, upright.
2. `python3 -I build.py raw out` – turned to swim along +z, centred, size 1, painted with colours per point.
3. `gltfpack -i out/<id>.gltf -o glb/<id>.glb -si <about 3000 ÷ triangles> -noq -kn -km` (4500 for the dolphin, whale, turtle, stingray and octopus).
4. `python3 -I credit.py ../../assets/sea glb/*.glb` – puts the credit back inside each file.
Pictures: rendered with the app's own three.js, 240×180, transparent.
