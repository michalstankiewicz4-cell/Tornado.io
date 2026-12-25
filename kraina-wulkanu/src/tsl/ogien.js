/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec4, float, vec2, If, length, mul, sqrt, cos, sin, add, smoothstep, vec3, max, normalize, floor, fract, sub, min, dot, pow, mix, abs } from 'three/tsl';
import { uO, uTm, uPix, uWi, uVP, uLk, uRes, uNz_l } from '../dane.js';
import { h2, vn } from './szum.js';
import { oGZ, osH, oLW } from './osobliwosci.js';
import { bb } from './swiatlo.js';


export const Og = struct( {
	kl: 'vec4',
	Q: 'vec2',
	K: 'vec4'
}, 'Og' );

export const ogienV = /*@__PURE__*/ Fn( ( [ iid, q ] ) => {

	const r_ = Og().toVar();
	r_.get( 'kl' ).assign( vec4( 2., 2., 2., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'K' ).assign( vec4( 0. ) );
	const i = float( iid ).toVar();
	const a = float( h2( vec2( i, 3. ) ) ).toVar(), b = float( h2( vec2( i, 17. ) ) ).toVar(), c = float( h2( vec2( i, 41. ) ) ).toVar(), e = float( h2( vec2( i, 67. ) ) ).toVar();

	If( iid.lessThan( 560 ), () => {

		If( length( uO.xy.sub( oGZ ) ).greaterThan( 9000. ), () => {

			return r_;

		} );

		const R_ = float( mul( 30.5, sqrt( a ) ) ).toVar();
		const an = float( i.mul( 2.3999632 ) ).toVar();
		const p = vec2( oGZ.add( R_.mul( vec2( cos( an ), sin( an ) ) ) ).add( mul( 2., vec2( b.sub( .5 ), c.sub( .5 ) ) ) ) ).toVar();

		If( vn( p.sub( oGZ ).mul( .16 ).add( 11. ) ).lessThan( .30 ), () => {

			return r_;

		} );

		const z = float( osH( p, 791.46 ) ).toVar();
		const h = float( add( .5, mul( 2.8, c ).mul( c ).mul( c ) ).add( mul( 1.3, smoothstep( 20., 4., R_ ) ).mul( b ) ) ).toVar();

		If( iid.lessThan( 26 ), () => {

			h.assign( add( 3., mul( 4., b ) ) );

		} );

		h.mulAssign( add( .85, mul( .3, vn( vec2( uTm.mul( 1.3 ), i ) ) ) ) );
		const w = float( h.mul( add( .34, mul( .26, e ) ) ) ).toVar();
		const dz = float( length( vec3( p, z ).sub( uO ) ) ).toVar();
		w.assign( max( w, dz.mul( uPix ).mul( .8 ) ) );
		const s = vec2( normalize( vec2( p.y.sub( uO.y ).negate(), p.x.sub( uO.x ) ) ) ).toVar();
		const P_ = vec3( p.add( s.mul( q.x ).mul( w ) ).add( vec2( .10, .04 ).mul( uWi ).mul( h ).mul( max( q.y, 0. ) ) ), z.sub( .25 ).add( q.y.mul( .5 ).add( .5 ).mul( h ) ) ).toVar();
		r_.get( 'kl' ).assign( uVP.mul( vec4( P_.sub( uO ), 1. ) ) );
		r_.get( 'K' ).assign( vec4( h, i, add( .9, mul( .25, e ) ), 0. ) );

		return r_;

	} );

	If( length( uO.xy.sub( oLW ) ).greaterThan( 6000. ).or( uLk.lessThan( .3 ) ), () => {

		return r_;

	} );

	const n = float( iid.sub( 560 ) ).toVar();
	const f = float( floor( n.div( 70. ) ) ).toVar();
	const c0 = vec2( - 22., 14. ).toVar();
	const zz = float( 1219.6 ).toVar();

	If( f.greaterThan( .5 ).and( f.lessThan( 1.5 ) ), () => {

		c0.assign( vec2( 26., - 19. ) );

	} );

	If( f.greaterThan( 1.5 ).and( f.lessThan( 2.5 ) ), () => {

		c0.assign( vec2( 110., - 38. ) );
		zz.assign( 1237.8 );

	} );

	If( f.greaterThan( 2.5 ), () => {

		c0.assign( vec2( 37., 106. ) );
		zz.assign( 1232.6 );

	} );

	const T = float( add( 1.5, mul( .6, a ) ) ).toVar();
	const t = float( uTm.div( T ).add( b.mul( 7. ) ) ).toVar();
	const cy = float( floor( t ) ).toVar();
	t.assign( fract( t ).mul( T ) );
	const s1 = float( h2( vec2( i, cy ) ) ).toVar(), s2 = float( h2( vec2( cy, i.add( 9. ) ) ) ).toVar(), s3 = float( h2( vec2( i.add( 31. ), cy ) ) ).toVar();
	const si = float( smoothstep( .35, .75, vn( vec2( uTm.mul( .13 ), f.mul( 7. ) ) ) ) ).toVar();
	const vv = vec3( s1.sub( .5 ).mul( 4.6 ), s2.sub( .5 ).mul( 4.6 ), add( 3., mul( 5.2, s3 ) ).mul( add( .35, mul( .75, si ) ) ) ).toVar();
	const P_ = vec3( vec3( oLW.add( c0 ).add( vec2( s2.sub( .5 ), s3.sub( .5 ) ).mul( 3. ) ), zz ).add( vv.mul( t ) ) ).toVar();
	P_.z.subAssign( mul( 4.905, t ).mul( t ) );

	If( P_.z.lessThan( zz.sub( .3 ) ), () => {

		return r_;

	} );

	const g = vec4( uVP.mul( vec4( P_.sub( uO ), 1. ) ) ).toVar();
	const px = float( max( add( .07, mul( .20, s1 ).mul( s1 ) ).div( g.w.mul( uPix ) ), .8 ) ).toVar();
	r_.get( 'kl' ).assign( vec4( g.xy.add( q.mul( px ).div( uRes ).mul( 2. ).mul( g.w ) ), g.z, g.w ) );
	r_.get( 'K' ).assign( vec4( 0., sub( 1., t.mul( .30 ) ), min( add( .07, mul( .20, s1 ).mul( s1 ) ).div( g.w.mul( uPix ) ), 1. ), 1. ) );

	return r_;

}, { iid: 'int', q: 'vec2', return: 'Og' } );

export const ogienF = /*@__PURE__*/ Fn( ( [ Q, K ] ) => {

	If( K.w.greaterThan( .5 ), () => {

		const d = float( sub( 1., dot( Q, Q ) ) ).toVar();

		If( d.lessThanEqual( 0. ), () => {

			return vec4( 0. );

		} );

		return vec4( bb( mul( 1.1, K.y ) ).mul( 1.5 ).mul( d ).mul( K.z ), 0. );

	} );

	const y = float( Q.y.mul( .5 ).add( .5 ) ).toVar();
	const t = float( uTm.mul( add( 1.5, mul( .5, K.z ) ) ).div( sqrt( K.x ) ) ).toVar();
	const n1 = float( uNz_l( vec3( Q.x.mul( .10 ).add( K.y.mul( .137 ) ), y.mul( .17 ).mul( sqrt( K.x ) ).sub( t.mul( .30 ) ), K.y.mul( .071 ).add( uTm.mul( .03 ) ) ), 0. ).r ).toVar(), n2 = float( uNz_l( vec3( Q.x.mul( .26 ).add( K.y.mul( .31 ) ), y.mul( .44 ).mul( sqrt( K.x ) ).sub( t.mul( .62 ) ), K.y.mul( .11 ) ), 0. ).r ).toVar();
	const x = float( Q.x.add( n1.sub( .5 ).mul( 2.6 ).mul( y ) ) ).toVar();
	const w = float( mul( .74, pow( max( sub( 1., y ), 0. ), .55 ) ).mul( mix( .45, 1., smoothstep( 0., .22, y ) ) ).add( .03 ) ).toVar();
	const b = float( smoothstep( w.mul( 1.1 ), 0., abs( x ) ).mul( smoothstep( y.mul( .92 ).sub( .34 ), y.mul( .92 ).add( .36 ), n2.mul( 1.05 ).add( .10 ).sub( mul( .25, y ) ) ) ) ).toVar();
	const c = vec3( mix( vec3( 1., .20, .028 ), vec3( 1., .60, .205 ), smoothstep( .15, .85, b.mul( sub( 1.15, y.mul( .8 ) ) ) ) ) ).toVar();
	c.addAssign( vec3( .05, .12, .5 ).mul( smoothstep( .16, .02, y ) ).mul( .35 ) );

	return vec4( c.mul( b ).mul( b ).mul( .80 ).mul( K.z ).mul( smoothstep( 1., .75, abs( Q.x ) ) ).mul( smoothstep( 0., .10, y ) ), 0. );

}, { Q: 'vec2', K: 'vec4', return: 'vec4' } );
