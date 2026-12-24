/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, fract, dot, vec2, floor, sub, mul, mix, float, Loop, mat2 } from 'three/tsl';


export const h2 = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec3( fract( vec3( p.xyx ).mul( .1031 ) ) ).toVar();
	q.addAssign( dot( q, q.yzx.add( 33.33 ) ) );

	return fract( q.x.add( q.y ).mul( q.z ) );

}, { p: 'vec2', return: 'float' } );

export const vn = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	f.assign( f.mul( f ).mul( sub( 3., mul( 2., f ) ) ) );

	return mix( mix( h2( i ), h2( i.add( vec2( 1, 0 ) ) ), f.x ), mix( h2( i.add( vec2( 0, 1 ) ) ), h2( i.add( vec2( 1, 1 ) ) ), f.x ), f.y );

}, { p: 'vec2', return: 'float' } );

export const fb = /*@__PURE__*/ Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const a = float( 0. ).toVar(), w = float( .5 ).toVar();

	Loop( 4, () => {

		a.addAssign( w.mul( vn( p ) ) );
		p.assign( mat2( 1.6, - 1.2, 1.2, 1.6 ).mul( p ).add( 7.3 ) );
		w.mulAssign( .5 );

	} );

	return a;

}, { p: 'vec2', return: 'float' } );

export const ign = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return fract( mul( 52.9829189, fract( dot( p, vec2( .06711056, .00583715 ) ) ) ) );

}, { p: 'vec2', return: 'float' } );
