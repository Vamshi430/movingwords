# Local vision models

Downloaded from Google's public MediaPipe model distribution:

- Face Landmarker: https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
- Selfie Segmenter: https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite

Runtime and package license: node_modules/@mediapipe/tasks-vision. Model documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker and https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter . The portrait in tests/fixtures is Google's MediaPipe demonstration image, from https://storage.googleapis.com/mediapipe-assets/portrait.jpg, used for local verification.

Models execute on the device in a worker. The person mask is an estimate, not pixel-perfect rotoscoping; fine hair, fast motion and overlapping people can fail. Face tracking targets one detected face.
