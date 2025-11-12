/**
 * @file Class for a stereo unwarp renderer
 *
 * @copyright The Board of Trustees of the Leland Stanford Junior University
 * @version 2022/04/28
 */


/**
 * StereoUnwarpRenderer
 *
 * @class StereoUnwarpRenderer
 * @classdesc Class for stereo unwarp rendering.
 * This class should be used for adding some post effects on a pre-rendered scene.
 *
 *
 * @param  {THREE.WebGLRenderer} webglRenderer renderer
 * @param  {DisplayParameters} dispParams    display parameters
 */

const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');

//const img_texture = textureLoader.load('textures/normal0.jpg');
console.log("hello")

var StereoUnwarpRenderer = function ( webglRenderer, dispParams ) {

	// Alias for accessing this from a closure
	var _this = this;

	var camera = new THREE.Camera();

	var sceneL = new THREE.Scene();

	var sceneR = new THREE.Scene();

	var centerCoord = computeCenterCoord( dispParams );


	// Left eye
	this.renderTargetL = new THREE.WebGLRenderTarget(
		dispParams.canvasWidth, dispParams.canvasHeight );
	this.renderTargetL.depthTexture =  new THREE.DepthTexture();

	var materialL = setUnwarpMaterial( this.renderTargetL, centerCoord.L, img_left, depth_left,-1);

	var meshL = new THREE.Mesh(
		new THREE.PlaneBufferGeometry( 2, 2 ), materialL );

	sceneL.add( meshL );


	// Right eye
	this.renderTargetR = new THREE.WebGLRenderTarget(
		dispParams.canvasWidth, dispParams.canvasHeight );

		this.renderTargetR.depthTexture =  new THREE.DepthTexture();

	var materialR = setUnwarpMaterial( this.renderTargetR, centerCoord.R, img_right, depth_right, 1);

	var meshR = new THREE.Mesh(
		new THREE.PlaneBufferGeometry( 2, 2 ), materialR );

	sceneR.add( meshR );



	/* Functions */

	function setUnwarpMaterial( renderTarget, centerCoord, img_texture, cam_depth, offset_val) {
		console.log(renderTarget.depthTexture);
		var material = new THREE.RawShaderMaterial( {

			uniforms: {

				renderTexture: { value: renderTarget.texture },

				depthMap: {value: renderTarget.depthTexture},

				cameraRGB: {value: img_texture},

				cameraDepth: {value: cam_depth},

				projectionMat: { value: new THREE.Matrix4() },

				invProjectionMat: { value: new THREE.Matrix4() },

				centerCoordinate: { value: centerCoord },

				K: { value: new THREE.Vector2() },

				distLensScreen: { value: dispParams.distLensScreen },

				viewportSize: { value: new THREE.Vector2(
					dispParams.pixelPitch * dispParams.canvasWidth / 2,
					dispParams.pixelPitch * dispParams.canvasHeight)
				},

				offset: {value: offset_val}

			},

			vertexShader: $( "#vShaderUnwarp" ).text(),

			fragmentShader: $( "#fShaderUnwarp" ).text()

		} );

		return material;

	}

	function render( state, stereoProjectionMat ) {

		// Update the uniforms for the lens distortion parameters
		materialL.uniforms.K.value = state.lensDistortion;

		materialR.uniforms.K.value = state.lensDistortion;

		materialL.uniforms.projectionMat.value.copy( stereoProjectionMat.L );

		materialL.uniforms.invProjectionMat.value.copy( stereoProjectionMat.L ).invert();

		materialR.uniforms.projectionMat.value.copy( stereoProjectionMat.R );

		materialR.uniforms.invProjectionMat.value.copy( stereoProjectionMat.R ).invert();

		webglRenderer.setRenderTarget( null );

		webglRenderer.setScissorTest( true );

		// Render for left eye on the left side
		webglRenderer.setScissor(
			0, 0, dispParams.canvasWidth / 2, dispParams.canvasHeight );

		webglRenderer.setViewport(
			0, 0, dispParams.canvasWidth / 2, dispParams.canvasHeight );

		webglRenderer.render( sceneL, camera );


		// Render for right eye on the right side
		webglRenderer.setScissor(
			dispParams.canvasWidth / 2, 0,
			dispParams.canvasWidth / 2, dispParams.canvasHeight );

		webglRenderer.setViewport(
			dispParams.canvasWidth / 2, 0,
			dispParams.canvasWidth / 2, dispParams.canvasHeight );

		webglRenderer.render( sceneR, camera );


		webglRenderer.setScissorTest( false );

	}


	// A function to compute frustum parameters for stereo rendering.
	// Returns top/bottom/left/right values for left and right eyes.
	//
	// OUTPUT:
	// (L) center coordinates for the left eye as THREE.Vector2 (in texture (u,v) coordinates)
	// (R) center coordinates for the right eye as THREE.Vector2 (in texture (u,v) coordinates)
	//
	// NOTE:
	// TODO (2.2.1) Lens Distortion Center
	// The default values are wrong. Replace them.
	// All the parameters you need for your calculations are found in the function arguments.
	function computeCenterCoord( dispParams ) {

		var halfIpd = dispParams.ipd / 2 / dispParams.pixelPitch;

		var centerCoordL = new THREE.Vector2(
			1.0 - halfIpd / ( dispParams.canvasWidth / 2 ), 1 / 2 );

		var centerCoordR = new THREE.Vector2(
			halfIpd / ( dispParams.canvasWidth / 2 ), 1 / 2	);

		return { L: centerCoordL, R: centerCoordR };

	}

	/* Event listeners */

	// Function to fetch a new frame
	async function fetchFrame() {
		const response = await fetch('http://127.0.0.1:5000/frame');
		const data = await response.json();
		const rgb_img = new Image();
		rgb_img.src = 'data:image/jpeg;base64, ' + data.rgb_frame;
		rgb_img.onload = () => {
			img_left.image = rgb_img;
			img_left.needsUpdate = true;

			img_right.image = rgb_img;
			img_right.needsUpdate = true;
		};
		const depth_img = new Image(); 
		depth_img.src = 'data:image/jpeg;base64, ' + data.depth_frame; 
		depth_img.onload = () => {
			depth_left.image = depth_img;
			depth_left.needsUpdate = true;
			depth_right.image = depth_img;
			depth_right.needsUpdate = true;
		};
	}

	// Periodically fetch a new frame
	setInterval(fetchFrame, 100); // Adjust the interval as needed

	// Automatic update of the renderer size when the window is resized.
	$( window ).resize( function () {

		_this.renderTargetL.setSize(
			dispParams.canvasWidth, dispParams.canvasWidth );

		_this.renderTargetR.setSize(
			dispParams.canvasWidth, dispParams.canvasWidth );

	} );



	/* Expose as public functions */

	this.setUnwarpMaterial = setUnwarpMaterial;

	this.computeCenterCoord = computeCenterCoord;

	this.render = render;

};
